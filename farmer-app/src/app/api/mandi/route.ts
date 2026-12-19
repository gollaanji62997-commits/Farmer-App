import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const AGMARKNET_RESOURCE_URL =
  'https://api.data.gov.in/resource/9af80d2a-0d6f-42e5-a5c1-1f0b89d651a7'

export type MandiRow = { crop: string; price: string; market: string }

// Realistic local AP / Telangana mandi data used when the API key is missing
// or the government API is rate-limited / unreachable.
const FALLBACK_ROWS: MandiRow[] = [
  { crop: 'Tomato', price: '₹1,280', market: 'Madanapalle, AP' },
  { crop: 'Paddy', price: '₹1,880', market: 'Nellore, AP' },
  { crop: 'Groundnut', price: '₹5,260', market: 'Madanapalle, AP' },
  { crop: 'Red Chilli', price: '₹9,050', market: 'Guntur, AP' },
  { crop: 'Cotton', price: '₹5,740', market: 'Adoni, AP' },
  { crop: 'Onion', price: '₹1,450', market: 'Warangal, TS' },
  { crop: 'Maize', price: '₹2,010', market: 'Karimnagar, TS' },
  { crop: 'Turmeric', price: '₹7,450', market: 'Nizamabad, TS' },
  { crop: 'Bengal Gram', price: '₹5,120', market: 'Nizamabad, TS' },
  { crop: 'Sweet Potato', price: '₹2,350', market: 'Visakhapatnam, AP' },
]

function pickField(item: Record<string, unknown>, ...keys: string[]): unknown {
  for (const key of keys) {
    if (Object.hasOwn(item, key)) {
      const val = item[key]
      if (val != null && val !== '') return val
    }
  }
  // Try case-insensitive match as a fallback.
  const lowerMap = new Map(Object.keys(item).map((k) => [k.toLowerCase(), k]))
  for (const key of keys) {
    const actual = lowerMap.get(key.toLowerCase())
    if (actual) {
      const val = item[actual]
      if (val != null && val !== '') return val
    }
  }
  return undefined
}

function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function parseLiveRows(json: unknown): MandiRow[] {
  const records = (() => {
    if (Array.isArray(json)) return json
    if (json && typeof json === 'object') {
      const obj = json as Record<string, unknown>
      for (const key of ['records', 'data', 'results']) {
        if (Array.isArray(obj[key])) return obj[key] as unknown[]
      }
    }
    return []
  })()

  const rows: MandiRow[] = []
  for (const raw of records.slice(0, 60)) {
    if (!raw || typeof raw !== 'object') continue
    const record = raw as Record<string, unknown>
    const cropRaw = String(pickField(record, 'commodity', 'crop', 'product') ?? '').trim()
    const priceRaw = pickField(record, 'modal_price', 'price', 'max_price', 'min_price')
    const marketRaw = String(pickField(record, 'market', 'market_name', 'mandi') ?? '').trim()
    const stateRaw = String(pickField(record, 'state', 'state_name') ?? '').trim()
    const districtRaw = String(pickField(record, 'district', 'district_name') ?? '').trim()

    const priceNum = Number(priceRaw)
    if (!cropRaw || !Number.isFinite(priceNum) || priceNum <= 0) continue

    const marketName = [marketRaw || districtRaw, stateRaw].filter(Boolean).join(', ')
    rows.push({
      crop: toTitleCase(cropRaw),
      price: `₹${priceNum.toLocaleString('en-IN')}`,
      market: marketName || 'Local Mandi',
    })
  }
  return rows
}

export async function GET() {
  const apiKey = process.env.DATA_GOV_API_KEY
  const now = new Date().toISOString()

  if (!apiKey) {
    return NextResponse.json({
      success: true,
      source: 'fallback',
      message: 'DATA_GOV_API_KEY not configured. Showing local AP/TS mandi rates.',
      updatedAt: now,
      rows: FALLBACK_ROWS,
    })
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 8000)
    try {
      const url = `${AGMARKNET_RESOURCE_URL}?api-key=${encodeURIComponent(apiKey)}&format=json&limit=60`
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
        cache: 'no-store',
      })

      if (!res.ok) {
        throw new Error(`Agmarknet API HTTP ${res.status}`)
      }

      const json = await res.json()
      const rows = parseLiveRows(json)
      if (rows.length === 0) {
        throw new Error('Agmarknet API returned no records')
      }

      return NextResponse.json({
        success: true,
        source: 'live',
        updatedAt: now,
        rows,
      })
    } finally {
      clearTimeout(timeoutId)
    }
  } catch (error) {
    console.warn('Live mandi fetch failed, using fallback data:', error)
    return NextResponse.json({
      success: true,
      source: 'fallback',
      message: 'Live mandi data is unavailable right now. Showing local AP/TS mandi rates.',
      updatedAt: now,
      rows: FALLBACK_ROWS,
    })
  }
}
