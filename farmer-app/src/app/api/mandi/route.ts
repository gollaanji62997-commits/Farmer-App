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

async function fetchState(state: string): Promise<{ cached: CachedState; stale: boolean }> {
  const now = Date.now()
  const existing = stateCache.get(state)
  if (existing && now - existing.fetchedAt < CACHE_TTL_MS) {
    return { cached: existing, stale: false }
  }

  const apiKey = process.env.DATA_GOV_API_KEY
  if (!apiKey || !apiKey.trim()) {
    throw new Error('MISSING_API_KEY')
  }

  const params = new URLSearchParams()
  params.set('api-key', apiKey.trim())
  params.set('format', 'json')
  params.set('limit', '5000')
  params.set('filters[state]', state)

  const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?${params.toString()}`

  let res: Response
  try {
    res = await fetch(url, { next: { revalidate: 1800 } })
  } catch (err) {
    if (existing) return { cached: existing, stale: true }
    throw err
  }

  if (!res.ok) {
    if (existing) return { cached: existing, stale: true }
    const text = await res.text().catch(() => '')
    throw new Error(`UPSTREAM_${res.status}: ${text}`.trim())
  }

  let json: any
  try {
    json = await res.json()
  } catch (err) {
    if (existing) return { cached: existing, stale: true }
    throw err
  }

  const rawRecords = Array.isArray(json?.records) ? json.records : []
  const records = parseRecords(rawRecords)
  const cached: CachedState = {
    records,
    fetchedAt: Date.now(),
    upstreamTotal: Number(json?.total) || rawRecords.length,
  }
  stateCache.set(state, cached)
  return { cached, stale: false }
}

export async function GET(req: NextRequest) {
  const apiKey = process.env.DATA_GOV_API_KEY
  if (!apiKey || !apiKey.trim()) {
    return NextResponse.json(
      { error: 'MISSING_API_KEY', message: 'DATA_GOV_API_KEY is not configured in .env.local' },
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
      // No real cached data yet: never return estimated/dummy data.
      return NextResponse.json(
        {
          success: true,
          source: 'official_agmarknet',
          records: [],
          total: 0,
          upstreamTotal: 0,
          updatedAt: null,
          unavailable: true,
          message: 'Live APMC data is temporarily unavailable. Please try again shortly.',
        },
        { status: 200 },
      )
    }
  }

  const { cached, stale } = fetched
  let records = cached.records

  if (district && district.toLowerCase() !== 'all') {
    records = records.filter((r) => r.district.toLowerCase() === district.toLowerCase())
  }
  if (market && market.toLowerCase() !== 'all') {
    records = records.filter((r) => r.market.toLowerCase() === market.toLowerCase())
  }
  if (commodity && commodity.toLowerCase() !== 'all') {
    records = records.filter((r) => r.commodity.toLowerCase() === commodity.toLowerCase())
  }

  if (records.length === 0 && cached.records.length > 0) {
    // keep empty result explicit (no dummy data)
  }

  const body: any = {
    success: true,
    source: 'official_agmarknet',
    records,
    total: records.length,
    upstreamTotal: cached.upstreamTotal,
    updatedAt: new Date(cached.fetchedAt).toISOString(),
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
