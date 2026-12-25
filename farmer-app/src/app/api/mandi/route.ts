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
const MAX_PAGES = 3
const REFRESH_MS = 2 * 60 * 60 * 1000
const FETCH_TIMEOUT_MS = 9000

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

function toNumber(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : NaN
}

function normalize(value: string | null): string {
  return (value || '').trim()
}

function parseRecords(rawRecords: unknown[]): MandiRecord[] {
  const records: MandiRecord[] = []
  for (const item of rawRecords) {
    const r = (item ?? {}) as Record<string, unknown>
    const stateVal = String(r.state ?? '').trim()
    const districtVal = String(r.district ?? '').trim()
    const marketVal = String(r.market ?? '').trim()
    const commodityVal = String(r.commodity ?? '').trim()
    const varietyVal = String(r.variety ?? 'Local').trim()
    const gradeVal = String(r.grade ?? 'FAQ').trim()
    const arrivalDate = String(r.arrival_date ?? '').trim()

    const minPrice = toNumber(r.min_price)
    const maxPrice = toNumber(r.max_price)
    const modalPrice = toNumber(r.modal_price)

    if (!stateVal || !districtVal || !marketVal || !commodityVal) continue
    if (!Number.isFinite(modalPrice) || modalPrice <= 0) continue

    records.push({
      state: stateVal,
      district: districtVal,
      market: marketVal,
      commodity: commodityVal,
      variety: varietyVal || 'Local',
      grade: gradeVal || 'FAQ',
      arrival_date: arrivalDate || new Date().toLocaleDateString('en-IN'),
      min_price: Number.isFinite(minPrice) && minPrice > 0 ? minPrice : modalPrice,
      max_price: Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : modalPrice,
      modal_price: modalPrice,
    })
  }
  return records
}

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    return await fetch(url, { cache: 'no-store', signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function fetchLiveRecords(apiKey: string, state: string): Promise<MandiRecord[]> {
  const allRaw: unknown[] = []
  let offset = 0

  for (let page = 0; page < MAX_PAGES; page++) {
    const params = new URLSearchParams()
    params.set('api-key', apiKey.trim())
    params.set('format', 'json')
    params.set('limit', String(PAGE_LIMIT))
    params.set('offset', String(offset))
    if (state && state.toLowerCase() !== 'all') {
      params.set('filters[state]', state)
    }

    const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?${params.toString()}`
    const res = await fetchWithTimeout(url)

    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`UPSTREAM_${res.status}: ${text.slice(0, 150)}`.trim())
    }

    const json = (await res.json()) as { records?: unknown[] }
    const rawRecords = Array.isArray(json?.records) ? json.records : []
    allRaw.push(...rawRecords)

    if (rawRecords.length < PAGE_LIMIT) break
    offset += rawRecords.length
  }

  return parseRecords(allRaw)
}

function matchState(recordState: string, filterState: string): boolean {
  if (!filterState || filterState.toLowerCase() === 'all') return true
  return recordState.trim().toLowerCase() === filterState.trim().toLowerCase()
}

function matchDistrict(recordDistrict: string, filterDistrict: string): boolean {
  if (!filterDistrict || filterDistrict.toLowerCase() === 'all') return true
  const d = recordDistrict.trim().toLowerCase()
  const f = filterDistrict.trim().toLowerCase()
  if (f === 'bellary' || f === 'ballari') return d === 'bellary' || d === 'ballari'
  return d === f || d.includes(f)
}

function matchCommodity(recordCommodity: string, filterCommodity: string): boolean {
  if (!filterCommodity || filterCommodity.toLowerCase() === 'all') return true
  const c = recordCommodity.trim().toLowerCase()
  const f = filterCommodity.trim().toLowerCase()
  if (f === 'chilli (green)' || f === 'green chilli') {
    return c.includes('chilli') && (c.includes('green') || !c.includes('dry'))
  }
  if (f === 'dry red chilli') {
    return c.includes('chilli') && (c.includes('dry') || c.includes('red'))
  }
  if (f === 'ground nut' || f === 'groundnut') return c.includes('ground')
  if (f === 'bhindi') return c.includes('bhindi') || c.includes('lady')
  if (f === 'red gram') return c.includes('red gram') || c.includes('arhar') || c.includes('toor')
  if (f === 'sweet lime') return c.includes('sweet lime') || c.includes('mosambi')
  return c.includes(f)
}

async function getLatestFetchedAt(supabase: ReturnType<typeof serviceClient>, state: string): Promise<number> {
  if (!supabase) return 0
  try {
    let q = supabase.from('mandi_rates').select('fetched_at').order('fetched_at', { ascending: false }).limit(1)
    if (state && state.toLowerCase() !== 'all') q = q.eq('state', state)
    const { data, error } = await q
    if (error || !data?.[0]?.fetched_at) return 0
    return new Date(String(data[0].fetched_at)).getTime()
  } catch {
    return 0
  }
}

async function upsertRecords(supabase: ReturnType<typeof serviceClient>, records: MandiRecord[]): Promise<boolean> {
  if (!supabase || records.length === 0) return true
  try {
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

    const chunkSize = 500
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize)
      const { error } = await supabase
        .from('mandi_rates')
        .upsert(chunk, { onConflict: 'state,district,market,commodity,variety,grade' })
      if (error) {
        console.error('mandi_rates upsert error:', error.message)
        return false
      }
    }
    return true
  } catch (err) {
    console.error('mandi_rates upsert exception:', err)
    return false
  }
}

async function readAllCached(supabase: ReturnType<typeof serviceClient>): Promise<MandiRecord[]> {
  if (!supabase) return []
  try {
    const { data, error } = await supabase
      .from('mandi_rates')
      .select('*')
      .order('fetched_at', { ascending: false })
      .limit(3000)
    if (error || !data) return []

    return data.map((item) => {
      const r = item as Record<string, unknown>
      return {
        state: String(r.state ?? '').trim(),
        district: String(r.district ?? '').trim(),
        market: String(r.market ?? '').trim(),
        commodity: String(r.commodity ?? '').trim(),
        variety: String(r.variety ?? '').trim(),
        grade: String(r.grade ?? '').trim(),
        arrival_date: String(r.arrival_date ?? '').trim(),
        min_price: Number(r.min_price),
        max_price: Number(r.max_price),
        modal_price: Number(r.modal_price),
      }
    })
  } catch {
    return []
  }
}

function apply3StepFallback(
  allRecords: MandiRecord[],
  state: string,
  district: string,
  market: string,
  commodity: string,
): { records: MandiRecord[]; fallbackNote?: string } {
  const byCommodity = allRecords.filter((r) => matchCommodity(r.commodity, commodity))
  if (byCommodity.length === 0) return { records: [] }

  // 1. Exact: State + District + Market + Commodity
  const exact = byCommodity.filter((r) => {
    if (!matchState(r.state, state)) return false
    if (!matchDistrict(r.district, district)) return false
    if (market && market.toLowerCase() !== 'all' && r.market.toLowerCase() !== market.toLowerCase()) return false
    return true
  })
  if (exact.length > 0) return { records: exact }

  // 2. Fallback: Same State (any district)
  const sameState = byCommodity.filter((r) => matchState(r.state, state))
  if (sameState.length > 0) {
    return {
      records: sameState,
      fallbackNote: `${district || state} లో ఈరోజు లేవు — ${state} రాష్ట్రపు సమీప మార్కెట్ రేట్లు చూపిస్తున్నాము`,
    }
  }

  // 3. Fallback: Nationwide live/cached rates for that crop
  return {
    records: byCommodity,
    fallbackNote: `${state} లో ఈరోజు లేవు — ఇతర రాష్ట్రాల లైవ్ రేట్లు చూపిస్తున్నాము`,
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const state = normalize(searchParams.get('state')) || 'Andhra Pradesh'
  const district = normalize(searchParams.get('district'))
  const market = normalize(searchParams.get('market'))
  const commodity = normalize(searchParams.get('commodity'))

  const supabase = serviceClient()
  const apiKey = process.env.DATA_GOV_API_KEY || process.env.DATA_GOV_IN_API_KEY

  let stale = false
  let refreshError: string | null = null
  let liveRecords: MandiRecord[] = []

  const latest = supabase ? await getLatestFetchedAt(supabase, state) : 0
  const needsRefresh = !latest || Date.now() - latest > REFRESH_MS

  if (needsRefresh && apiKey && apiKey.trim()) {
    try {
      liveRecords = await fetchLiveRecords(apiKey, state)
      if (supabase && liveRecords.length > 0) {
        const ok = await upsertRecords(supabase, liveRecords)
        if (!ok) stale = true
      }
    } catch (err) {
      stale = true
      refreshError = err instanceof Error ? err.message : String(err)
    }
  } else if (!apiKey || !apiKey.trim()) {
    stale = true
    refreshError = 'DATA_GOV_API_KEY is missing in Vercel Environment Variables'
  }

  const cached = supabase ? await readAllCached(supabase) : []
  const pool = cached.length > 0 ? cached : liveRecords

  let result = apply3StepFallback(pool, state, district, market, commodity)

  // If even state-filtered cache had nothing for this crop, try one quick nationwide live fetch
  if (result.records.length === 0 && apiKey && apiKey.trim() && state.toLowerCase() !== 'all') {
    try {
      const allIndiaLive = await fetchLiveRecords(apiKey, 'all')
      if (supabase && allIndiaLive.length > 0) {
        await upsertRecords(supabase, allIndiaLive)
      }
      result = apply3StepFallback(allIndiaLive, state, district, market, commodity)
    } catch (err) {
      refreshError = err instanceof Error ? err.message : String(err)
    }
  }

  const latestAfter = supabase ? await getLatestFetchedAt(supabase, state) : Date.now()

  return NextResponse.json(
    {
      success: result.records.length > 0,
      source: liveRecords.length > 0 ? 'data_gov_in_live' : 'supabase_mandi_rates',
      records: result.records,
      total: result.records.length,
      updatedAt: latestAfter ? new Date(latestAfter).toISOString() : new Date().toISOString(),
      stale,
      message: result.fallbackNote || (result.records.length > 0 ? (stale ? 'చివరిగా వచ్చిన రేట్లు' : undefined) : refreshError || 'No market data available.'),
    },
    { status: 200 },
  )
}