import { NextRequest, NextResponse } from 'next/server'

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
  min_price_per_kg: number
  max_price_per_kg: number
  modal_price_per_kg: number
  price_per_kg: number
}

type CachedState = {
  records: MandiRecord[]
  fetchedAt: number
  upstreamTotal: number
  rawSampleKeys?: string[]
}

const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070'
const CACHE_TTL_MS = 30 * 60 * 1000
const stateCache = new Map<string, CachedState>()

function toNumber(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : NaN
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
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

    const perKg = round2(modalPrice / 100)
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
      min_price_per_kg: round2(minPrice / 100),
      max_price_per_kg: round2(maxPrice / 100),
      modal_price_per_kg: perKg,
      price_per_kg: perKg,
    })
  }
  return records
}

async function fetchAllPages(apiKey: string, state: string): Promise<{ records: MandiRecord[]; total: number; sampleKeys: string[] }> {
  const allRaw: any[] = []
  let offset = 0
  const limit = 1000
  let total = 0
  let sampleKeys: string[] = []

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const params = new URLSearchParams()
    params.set('api-key', apiKey.trim())
    params.set('format', 'json')
    params.set('limit', String(limit))
    params.set('offset', String(offset))
    if (state && state.toLowerCase() !== 'all') {
      params.set('filters[state]', state)
    }

    const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?${params.toString()}`
    const res = await fetch(url, { next: { revalidate: 1800 } })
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
    if (sampleKeys.length === 0 && rawRecords.length > 0) {
      sampleKeys = Object.keys(rawRecords[0])
    }
    allRaw.push(...rawRecords)
    total = Number(json?.total) || allRaw.length

    console.log('[mandi] page records:', rawRecords.length, 'accumulated:', allRaw.length, 'total:', total)

    if (rawRecords.length < limit || allRaw.length >= total) break
    offset += limit
    if (offset > 100000) break
  }

  return { records: parseRecords(allRaw), total, sampleKeys }
}

async function fetchState(state: string): Promise<{ cached: CachedState; stale: boolean }> {
  const now = Date.now()
  const existing = stateCache.get(state)
  if (existing && now - existing.fetchedAt < CACHE_TTL_MS) {
    return { cached: existing, stale: false }
  }

  const apiKey = process.env.DATA_GOV_API_KEY || process.env.DATA_GOV_IN_API_KEY
  if (!apiKey || !apiKey.trim()) {
    throw new Error('MISSING_API_KEY')
  }

  let result: { records: MandiRecord[]; total: number; sampleKeys: string[] }
  try {
    result = await fetchAllPages(apiKey, state)
  } catch (err) {
    if (existing) return { cached: existing, stale: true }
    throw err
  }

  const cached: CachedState = {
    records: result.records,
    fetchedAt: Date.now(),
    upstreamTotal: result.total,
    rawSampleKeys: result.sampleKeys,
  }
  stateCache.set(state, cached)
  return { cached, stale: false }
}

export async function GET(req: NextRequest) {
  const apiKey = process.env.DATA_GOV_API_KEY || process.env.DATA_GOV_IN_API_KEY
  if (!apiKey || !apiKey.trim()) {
    return NextResponse.json(
      { error: 'MISSING_API_KEY', status: 500, details: 'DATA_GOV_API_KEY is not configured in .env.local' },
      { status: 500 },
    )
  }

  const { searchParams } = new URL(req.url)
  const state = normalize(searchParams.get('state')) || 'Andhra Pradesh'
  const district = normalize(searchParams.get('district'))
  const market = normalize(searchParams.get('market'))
  const commodity = normalize(searchParams.get('commodity'))

  let fetched: { cached: CachedState; stale: boolean }
  try {
    fetched = await fetchState(state)
  } catch (err) {
    const existing = stateCache.get(state)
    if (existing) {
      fetched = { cached: existing, stale: true }
    } else {
      const message = err instanceof Error ? err.message : String(err)
      const status = message.startsWith('UPSTREAM_') ? Number(message.split('_')[1]) || 502 : 502
      return NextResponse.json(
        { error: 'UPSTREAM_ERROR', status, details: message },
        { status },
      )
    }
  }

  const { cached, stale } = fetched
  let records = cached.records

  // Widen: if commodity filter yields 0 records, try All India for that commodity.
  if (commodity && commodity.toLowerCase() !== 'all') {
    const filtered = records.filter((r) => r.commodity.toLowerCase().includes(commodity.toLowerCase()))
    if (filtered.length === 0 && state.toLowerCase() !== 'all') {
      try {
        const allIndia = await fetchState('All')
        const widened = allIndia.cached.records.filter((r) => r.commodity.toLowerCase().includes(commodity.toLowerCase()))
        if (widened.length > 0) {
          records = widened
        }
      } catch {
        // ignore widening failure
      }
    }
  }

  if (district && district.toLowerCase() !== 'all') {
    records = records.filter((r) => r.district.toLowerCase() === district.toLowerCase())
  }
  if (market && market.toLowerCase() !== 'all') {
    records = records.filter((r) => r.market.toLowerCase() === market.toLowerCase())
  }
  if (commodity && commodity.toLowerCase() !== 'all') {
    records = records.filter((r) => r.commodity.toLowerCase().includes(commodity.toLowerCase()))
  }

  const body: any = {
    success: true,
    source: 'official_agmarknet',
    records,
    total: records.length,
    upstreamTotal: cached.upstreamTotal,
    updatedAt: new Date(cached.fetchedAt).toISOString(),
    sampleKeys: cached.rawSampleKeys,
  }

  if (stale) {
    body.cached = true
    body.message = 'Showing last cached mandi data because data.gov.in is temporarily unavailable.'
  }

  if (records.length === 0) {
    body.message = body.message || 'No market data available for this filter today.'
  }

  return NextResponse.json(body, { status: 200 })
}
