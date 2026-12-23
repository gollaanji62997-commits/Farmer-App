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
}

const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070'

export async function GET(req: NextRequest) {
  const apiKey =
    process.env.DATA_GOV_API_KEY || process.env.NEXT_PUBLIC_DATA_GOV_API_KEY

  if (!apiKey || !apiKey.trim()) {
    return NextResponse.json(
      { error: 'MISSING_API_KEY', message: 'DATA_GOV_API_KEY is not configured in .env.local' },
      { status: 500 },
    )
  }

  const { searchParams } = new URL(req.url)
  const state = searchParams.get('state')
  const district = searchParams.get('district')
  const market = searchParams.get('market')
  const commodity = searchParams.get('commodity')

  const params = new URLSearchParams()
  params.set('api-key', apiKey)
  params.set('format', 'json')
  params.set('limit', '200')

  const addFilter = (key: string, value: string | null) => {
    if (value && value.trim() && value.trim().toLowerCase() !== 'all') {
      params.set(`filters[${key}]`, value.trim())
    }
  }

  addFilter('state', state)
  addFilter('district', district)
  addFilter('market', market)
  addFilter('commodity', commodity)

  const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?${params.toString()}`

  let res: Response
  try {
    res = await fetch(url, { cache: 'no-store' })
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
  const records: MandiRecord[] = rawRecords.map((r: any) => ({
    state: String(r?.state ?? ''),
    district: String(r?.district ?? ''),
    market: String(r?.market ?? ''),
    commodity: String(r?.commodity ?? ''),
    variety: String(r?.variety ?? ''),
    grade: String(r?.grade ?? ''),
    arrival_date: String(r?.arrival_date ?? ''),
    min_price: Number(r?.min_price) || 0,
    max_price: Number(r?.max_price) || 0,
    modal_price: Number(r?.modal_price) || 0,
  }))

  return NextResponse.json({
    records,
    total: Number(json?.total) || records.length,
    updatedAt: new Date().toISOString(),
  })
}