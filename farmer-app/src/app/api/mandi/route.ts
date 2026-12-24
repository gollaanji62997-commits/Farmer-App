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

const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070'

function toNumber(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : NaN
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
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
  const state = (searchParams.get('state') || 'Andhra Pradesh').trim() || 'Andhra Pradesh'
  const district = searchParams.get('district')
  const market = searchParams.get('market')
  const commodity = searchParams.get('commodity')

  const params = new URLSearchParams()
  params.set('api-key', apiKey.trim())
  params.set('format', 'json')
  params.set('limit', '100')
  params.set('filters[state]', state)

  const addFilter = (key: string, value: string | null) => {
    if (value && value.trim() && value.trim().toLowerCase() !== 'all') {
      params.set(`filters[${key}]`, value.trim())
    }
  }

  addFilter('district', district)
  addFilter('market', market)
  addFilter('commodity', commodity)

  const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?${params.toString()}`

  let res: Response
  try {
    res = await fetch(url, { next: { revalidate: 900 } })
  } catch {
    return NextResponse.json(
      { error: 'FETCH_FAILED', message: 'Could not reach data.gov.in. Check your internet.' },
      { status: 502 },
    )
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    return NextResponse.json(
      { error: 'UPSTREAM_ERROR', message: `data.gov.in returned ${res.status}: ${text}`.trim() },
      { status: res.status },
    )
  }

  let json: any
  try {
    json = await res.json()
  } catch {
    return NextResponse.json(
      { error: 'PARSE_ERROR', message: 'Invalid response from data.gov.in.' },
      { status: 502 },
    )
  }

  const rawRecords = Array.isArray(json?.records) ? json.records : []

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

  if (records.length === 0) {
    return NextResponse.json(
      {
        success: true,
        source: 'official_agmarknet',
        records: [],
        total: 0,
        updatedAt: new Date().toISOString(),
        message: 'No market data available for this filter today.',
      },
      { status: 200 },
    )
  }

  return NextResponse.json({
    success: true,
    source: 'official_agmarknet',
    records,
    total: records.length,
    upstreamTotal: Number(json?.total) || rawRecords.length,
    updatedAt: new Date().toISOString(),
  })
}
