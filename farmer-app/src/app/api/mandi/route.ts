import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

type MandiRecord = {
  state: string
  district: string
  market: string
  commodity: string
  variety: string
  grade: string
  arrival_date: string
  min_price: number
  max_price: number
  modal_price: number
}

const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070'
const PAGE_LIMIT = 1000
const MAX_PAGES = 30
const PAGE_DELAY_MS = 150
const REFRESH_MS = 3 * 60 * 60 * 1000

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function toNumber(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : NaN
}

function normalize(value: string | null): string {
  return (value || '').trim()
}

function parseRecords(rawRecords: any[]): MandiRecord[] {
  const records: MandiRecord[] = []
  for (const r of rawRecords) {
    const stateVal = String(r?.state ?? '').trim()
    const districtVal = String(r?.district ?? '').trim()
    const marketVal = String(r?.market ?? '').trim()
    const commodityVal = String(r?.commodity ?? '').trim()
    const varietyVal = String(r?.variety ?? '').trim()
    const gradeVal = String(r?.grade ?? '').trim()
    const arrivalDate = String(r?.arrival_date ?? '').trim()

    const minPrice = toNumber(r?.min_price)
    const maxPrice = toNumber(r?.max_price)
    const modalPrice = toNumber(r?.modal_price)

    if (!stateVal || !districtVal || !marketVal || !commodityVal || !arrivalDate) continue
    if (!Number.isFinite(minPrice) || !Number.isFinite(maxPrice) || !Number.isFinite(modalPrice)) continue
    if (minPrice <= 0 || maxPrice <= 0 || modalPrice <= 0) continue
    if (!(minPrice <= modalPrice && modalPrice <= maxPrice)) continue

    records.push({
      state: stateVal,
      district: districtVal,
      market: marketVal,
      commodity: commodityVal,
      variety: varietyVal,
      grade: gradeVal,
      arrival_date: arrivalDate,
      min_price: minPrice,
      max_price: maxPrice,
      modal_price: modalPrice,
    })
  }
  return records
}

async function fetchAllPages(apiKey: string, state: string): Promise<MandiRecord[]> {
  const allRaw: any[] = []
  let offset = 0
  let total = 0
  let pages = 0

  while (pages < MAX_PAGES) {
    const params = new URLSearchParams()
    params.set('api-key', apiKey.trim())
    params.set('format', 'json')
    params.set('limit', String(PAGE_LIMIT))
    params.set('offset', String(offset))
    if (state && state.toLowerCase() !== 'all') {
      params.set('filters[state]', state)
    }

    const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?${params.toString()}`
    const res = await fetch(url, { cache: 'no-store' })
    console.log('[mandi] upstream status:', res.status, 'state:', state, 'offset:', offset)

    if (!res.ok) {
      const text = await res.text().catch(() => '')
      console.error('[mandi] upstream error body:', text)
      throw new Error(`UPSTREAM_${res.status}: ${text}`.trim())
    }

    let json: any
    try {
      json = await res.json()
    } catch (err) {
      console.error('[mandi] JSON parse error:', err)
      throw err
    }

    const rawRecords = Array.isArray(json?.records) ? json.records : []
    allRaw.push(...rawRecords)
    total = Number(json?.total)
    if (!Number.isFinite(total) || total <= 0) total = allRaw.length

    console.log('[mandi] page records:', rawRecords.length, 'accumulated:', allRaw.length, 'total:', total)

    pages += 1
    if (rawRecords.length === 0) break
    if (allRaw.length >= total) break
    if (rawRecords.length < 10) break

    offset += rawRecords.length
    if (offset >= total) break
    await sleep(PAGE_DELAY_MS)
  }

  return parseRecords(allRaw)
}

async function getLatestFetchedAt(supabase: any, state: string): Promise<number> {
  let q = supabase.from('mandi_rates').select('fetched_at').order('fetched_at', { ascending: false }).limit(1)
  if (state.toLowerCase() !== 'all') q = q.eq('state', state)
  const { data, error } = await q
  if (error) {
    console.error('[mandi] latest fetched_at error:', error)
    return 0
  }
  const val = data?.[0]?.fetched_at
  return val ? new Date(val).getTime() : 0
}

async function upsertRecords(supabase: any, records: MandiRecord[]): Promise<boolean> {
  if (records.length === 0) return true
  const now = new Date().toISOString()
  const rows = records.map((r) => ({
    state: r.state,
    district: r.district,
    market: r.market,
    commodity: r.commodity,
    variety: r.variety,
    grade: r.grade,
    min_price: r.min_price,
    max_price: r.max_price,
    modal_price: r.modal_price,
    arrival_date: r.arrival_date,
    fetched_at: now,
  }))
  const { error } = await supabase
    .from('mandi_rates')
    .upsert(rows, { onConflict: 'state,district,market,commodity,variety,grade' })
  if (error) {
    console.error('[mandi] upsert error:', error)
    return false
  }
  return true
}

async function readRecords(supabase: any, state: string, district: string, market: string, commodity: string): Promise<MandiRecord[]> {
  let q = supabase.from('mandi_rates').select('*')
  if (state.toLowerCase() !== 'all') q = q.eq('state', state)
  if (district && district.toLowerCase() !== 'all') q = q.eq('district', district)
  if (market && market.toLowerCase() !== 'all') q = q.eq('market', market)
  if (commodity && commodity.toLowerCase() !== 'all') q = q.ilike('commodity', `%${commodity}%`)
  const { data, error } = await q
  if (error) {
    console.error('[mandi] read error:', error)
    return []
  }
  return (data || []).map((r: any) => ({
    state: String(r.state || '').trim(),
    district: String(r.district || '').trim(),
    market: String(r.market || '').trim(),
    commodity: String(r.commodity || '').trim(),
    variety: String(r.variety || '').trim(),
    grade: String(r.grade || '').trim(),
    arrival_date: String(r.arrival_date || '').trim(),
    min_price: Number(r.min_price),
    max_price: Number(r.max_price),
    modal_price: Number(r.modal_price),
  }))
}

export async function GET(req: NextRequest) {
  const supabase = serviceClient()
  if (!supabase) {
    return NextResponse.json({ error: 'MISSING_SUPABASE', status: 500, details: 'Supabase service client not configured.' }, { status: 500 })
  }

  const apiKey = process.env.DATA_GOV_API_KEY || process.env.DATA_GOV_IN_API_KEY
  if (!apiKey || !apiKey.trim()) {
    return NextResponse.json({ error: 'MISSING_API_KEY', status: 500, details: 'DATA_GOV_API_KEY is not configured.' }, { status: 500 })
  }

  const { searchParams } = new URL(req.url)
  const state = normalize(searchParams.get('state')) || 'Andhra Pradesh'
  const district = normalize(searchParams.get('district'))
  const market = normalize(searchParams.get('market'))
  const commodity = normalize(searchParams.get('commodity'))

  let stale = false
  let refreshError: string | null = null

  const latest = await getLatestFetchedAt(supabase, state)
  const needsRefresh = !latest || Date.now() - latest > REFRESH_MS

  if (needsRefresh) {
    try {
      const fetched = await fetchAllPages(apiKey, state)
      const ok = await upsertRecords(supabase, fetched)
      if (!ok) {
        stale = true
        refreshError = 'DB_UPSERT_FAILED'
      }
    } catch (err) {
      stale = true
      refreshError = err instanceof Error ? err.message : String(err)
      console.error('[mandi] refresh failed:', refreshError)
    }
  }

  const records = await readRecords(supabase, state, district, market, commodity)

  if (records.length === 0 && refreshError) {
    return NextResponse.json(
      { error: 'UPSTREAM_ERROR', status: 502, details: refreshError, records: [], stale: true },
      { status: 502 },
    )
  }

  const latestAfter = await getLatestFetchedAt(supabase, state)
  const body: any = {
    success: true,
    source: 'supabase_mandi_rates',
    records,
    total: records.length,
    updatedAt: latestAfter ? new Date(latestAfter).toISOString() : null,
    stale,
  }
  if (stale) {
    body.message = 'చివరిగా వచ్చిన రేట్లు'
  }
  if (records.length === 0) {
    body.message = body.message || 'No market data available for this filter today.'
  }

  return NextResponse.json(body, { status: 200 })
}
