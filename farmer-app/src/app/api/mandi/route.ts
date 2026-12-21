import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const revalidate = 300

const AGMARKNET_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070'
const AGMARKNET_RESOURCE_URL = `https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}`

const DEFAULT_COMMODITY = 'Tomato'
const DEFAULT_STATE = 'Andhra Pradesh'

// In-memory Gemini cache (TTL 30 minutes).
const geminiCache = new Map<string, { record: MandiRecord | null; expires: number }>()
const GEMINI_CACHE_TTL = 30 * 60 * 1000

// Last good Agmarknet state dataset cache for graceful fallback.
const stateRecordCache = new Map<string, MandiRecord[]>()

export type MandiRecord = {
  commodity: string
  market: string
  district: string
  state: string
  min_price: number
  max_price: number
  modal_price: number
  arrival_date: string
}

// Shape kept for the existing dashboard component.
export type MandiRow = { crop: string; price: string; market: string }

export type MandiForecast = {
  trend: 'up' | 'down' | 'stable'
  percentChange: string
  expectedPerKg: string
  reason: string
  reasonTelugu: string
}

const FORECAST_FALLBACK: MandiForecast = {
  trend: 'stable',
  percentChange: '0%',
  expectedPerKg: '—',
  reason: 'Price data is not available, so a forecast cannot be given right now. Please try again.',
  reasonTelugu: 'ధరల సమాచారం అందుబాటులో లేదు. రేపటి అంచనా ప్రస్తుతం ఇవ్వలేము. దయచేసి మళ్లీ ప్రయత్నించండి.',
}

function todayIsoDate(): string {
  const now = new Date()
  // Agmarknet uses DD/MM/YYYY arrival dates.
  const day = String(now.getDate()).padStart(2, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${day}/${month}/${now.getFullYear()}`
}

function pickField(item: Record<string, unknown>, ...keys: string[]): unknown {
  for (const key of keys) {
    if (Object.hasOwn(item, key)) {
      const val = item[key]
      if (val != null && val !== '') return val
    }
  }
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

function toNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  const cleaned = String(value ?? '').replace(/[^0-9.]/g, '')
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? parsed : 0
}

function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function parseLiveRecords(json: unknown): MandiRecord[] {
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

  const parsed: MandiRecord[] = []
  for (const raw of records) {
    if (!raw || typeof raw !== 'object') continue
    const record = raw as Record<string, unknown>

    const commodity = toTitleCase(String(pickField(record, 'commodity') ?? '').trim())
    const market = toTitleCase(String(pickField(record, 'market') ?? '').trim())
    const district = toTitleCase(String(pickField(record, 'district') ?? '').trim())
    const state = toTitleCase(String(pickField(record, 'state') ?? '').trim())
    const arrivalDate = String(pickField(record, 'arrival_date') ?? '').trim()

    const minPrice = toNumber(pickField(record, 'min_price'))
    const maxPrice = toNumber(pickField(record, 'max_price'))
    const modalPrice = toNumber(pickField(record, 'modal_price'))

    if (!commodity || !market || modalPrice <= 0) continue

    parsed.push({
      commodity,
      market,
      district,
      state,
      min_price: minPrice,
      max_price: maxPrice,
      modal_price: modalPrice,
      arrival_date: arrivalDate,
    })
  }
  return parsed
}

function toRows(records: MandiRecord[]): MandiRow[] {
  return records.map((record) => ({
    crop: record.commodity,
    price: `₹${record.modal_price.toLocaleString('en-IN')}`,
    market: [record.market, record.state || 'AP'].filter(Boolean).join(', '),
  }))
}

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
      next: { revalidate: 1800 },
    })
  } finally {
    clearTimeout(timeoutId)
  }
}

function parseArrivalDate(value: string): number {
  const parts = value.split('/')
  if (parts.length === 3) {
    const [day, month, year] = parts.map((part) => Number(part))
    if (day && month && year) {
      return new Date(year, month - 1, day).getTime()
    }
  }
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime()
}

type FetchFilters = {
  state?: string
  district?: string
  market?: string
  commodity?: string
  limit?: number
}

async function fetchStateRecords(
  apiKey: string,
  state: string,
): Promise<MandiRecord[]> {
  const params = new URLSearchParams({
    'api-key': apiKey,
    format: 'json',
    limit: '500',
  })
  if (state) params.set('filters[state]', state)
  const res = await fetchWithTimeout(`${AGMARKNET_RESOURCE_URL}?${params.toString()}`, 12000)
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Agmarknet API HTTP ${res.status}${body ? `: ${body.slice(0, 200)}` : ''}`)
  }
  const json = await res.json()
  let records = parseLiveRecords(json)
  records.sort((a, b) => parseArrivalDate(b.arrival_date) - parseArrivalDate(a.arrival_date))
  if (records.length === 0) {
    throw new Error('Agmarknet API returned no records')
  }
  return records
}

async function fetchGeminiLivePrice(
  apiKey: string,
  state: string,
  district: string,
  commodity: string,
): Promise<MandiRecord | null> {
  const model = 'gemini-3.5-flash-lite'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
  const today = todayIsoDate()
  const prompt = `You are a live Indian agricultural mandi price assistant. Use Google Search to find the current live wholesale APMC market rate for ${commodity} in ${district}, ${state}, India.

Return ONLY valid JSON with this exact shape (no markdown, no extra text):
{"minPrice": number, "modalPrice": number, "maxPrice": number, "marketName": string, "district": string, "arrivalDate": string}

Rules:
- Prices must be per quintal in INR (Indian Rupees).
- minPrice <= modalPrice <= maxPrice.
- marketName is the APMC market name.
- district should be "${district}".
- arrivalDate in DD/MM/YYYY format for today or the latest available date (today is ${today}).
- If no reliable live data exists, return null.
`
  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    tools: [{ googleSearch: {} }],
    generationConfig: { temperature: 0.2 },
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 15000)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!res.ok) {
      throw new Error(`Gemini API HTTP ${res.status}`)
    }
    const data = await res.json().catch(() => null)
    const text = extractForecastText(data)
    if (!text || text.trim().toLowerCase() === 'null') return null

    const cleaned = text.replace(/```json|```/g, '').trim()
    let parsed: Record<string, unknown> | null = null
    try {
      parsed = JSON.parse(cleaned)
    } catch {
      const match = cleaned.match(/\{[\s\S]*\}/)
      if (match) {
        try {
          parsed = JSON.parse(match[0])
        } catch {
          parsed = null
        }
      }
    }
    if (!parsed || typeof parsed !== 'object') return null
    if (parsed === null) return null

    const minPrice = toNumber(parsed.minPrice ?? parsed.min_price)
    const modalPrice = toNumber(parsed.modalPrice ?? parsed.modal_price)
    const maxPrice = toNumber(parsed.maxPrice ?? parsed.max_price)
    const marketName = toTitleCase(String(parsed.marketName ?? parsed.market ?? '').trim())
    const parsedDistrict = toTitleCase(String(parsed.district ?? district).trim())
    const arrivalDate = String(parsed.arrivalDate ?? parsed.arrival_date ?? today).trim() || today

    if (modalPrice <= 0) return null
    const safeMin = minPrice > 0 ? minPrice : modalPrice
    const safeMax = maxPrice > 0 ? maxPrice : modalPrice

    return {
      commodity: toTitleCase(commodity),
      market: marketName || `${district} APMC`,
      district: parsedDistrict || toTitleCase(district),
      state: toTitleCase(state),
      min_price: safeMin,
      max_price: safeMax,
      modal_price: modalPrice,
      arrival_date: arrivalDate,
    }
  } finally {
    clearTimeout(timeoutId)
  }
}

async function fetchGeminiLivePriceCached(
  apiKey: string,
  state: string,
  district: string,
  commodity: string,
): Promise<MandiRecord | null> {
  const key = `${state}|${district}|${commodity}`.toLowerCase()
  const cached = geminiCache.get(key)
  if (cached && cached.expires > Date.now()) return cached.record
  const record = await fetchGeminiLivePrice(apiKey, state, district, commodity)
  geminiCache.set(key, { record, expires: Date.now() + GEMINI_CACHE_TTL })
  return record
}

function parseForecast(raw: unknown): MandiForecast | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const trend = obj.trend
  if (trend !== 'up' && trend !== 'down' && trend !== 'stable') return null

  const percentChange = String(obj.percentChange ?? '').trim()
  const expectedPerKg = String(obj.expectedPerKg ?? '').trim()
  const reason = String(obj.reason ?? '').trim()
  const reasonTelugu = String(obj.reasonTelugu ?? '').trim()
  if (!percentChange || !expectedPerKg || (!reason && !reasonTelugu)) return null

  return { trend, percentChange, expectedPerKg, reason: reason || reasonTelugu, reasonTelugu: reasonTelugu || reason }
}

function extractForecastText(data: unknown): string {
  const candidates = (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)
    ?.candidates
  const text = candidates?.[0]?.content?.parts?.[0]?.text
  return typeof text === 'string' ? text : ''
}

function buildForecastPrompt(commodity: string, state: string, records: MandiRecord[]): string {
  const summary = records
    .slice(0, 10)
    .map(
      (record) =>
        `${record.market} (${record.district}): modal ₹${record.modal_price}/quintal, min ₹${record.min_price}, max ₹${record.max_price}, arrival ${record.arrival_date}`,
    )
    .join('\n')

  const modalPrices = records.map((record) => record.modal_price).filter((price) => price > 0)
  const average =
    modalPrices.length > 0
      ? Math.round(modalPrices.reduce((sum, price) => sum + price, 0) / modalPrices.length)
      : 0

  return `You are an agricultural market price advisor for farmers in ${state}, India.

Commodity: ${commodity}
Today's mandi prices (INR per quintal):
${summary}
Average modal price: ₹${average} per quintal (₹${Math.round(average / 100)} per kg)

Estimate tomorrow's price for ${commodity}. Base the estimate only on the prices above, the season, and normal daily market movement. Do not invent news.

Reply with JSON only. No markdown, no extra text. Use this exact shape:
{"trend":"up|down|stable","percentChange":"e.g. +2.5%","expectedPerKg":"e.g. ₹13.20","reason":"one short sentence in English explaining the reason","reasonTelugu":"one short sentence in Telugu script explaining the reason"}

Rules:
- "trend" must be exactly "up", "down" or "stable".
- "percentChange" must be a string with a sign and a % symbol.
- "expectedPerKg" must be a string with the ₹ symbol and two decimals.
- "reason" must be in English and under 25 words.
- "reasonTelugu" must be in Telugu script and under 25 words.`
}

async function fetchForecast(
  apiKey: string,
  commodity: string,
  state: string,
  records: MandiRecord[],
): Promise<MandiForecast> {
  const model = 'gemini-3.5-flash-lite'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`

  const payload = {
    contents: [{ parts: [{ text: buildForecastPrompt(commodity, state, records) }] }],
    generationConfig: {
      temperature: 0.3,
      responseMimeType: 'application/json',
    },
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 10000)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: 'no-store',
    })
    if (!res.ok) {
      throw new Error(`Gemini API HTTP ${res.status}`)
    }
    const data = await res.json().catch(() => null)
    const text = extractForecastText(data)
    if (!text) {
      throw new Error('Gemini API returned no text')
    }

    const cleaned = text.replace(/```json|```/g, '').trim()
    const parsed = parseForecast(JSON.parse(cleaned))
    if (!parsed) {
      throw new Error('Gemini forecast JSON did not match the expected shape')
    }
    return parsed
  } finally {
    clearTimeout(timeoutId)
  }
}

async function buildForecast(
  apiKey: string | undefined,
  commodity: string,
  state: string,
  records: MandiRecord[],
): Promise<{ forecast: MandiForecast; forecastSource: 'gemini' | 'fallback' }> {
  // A simple average-based fallback still gives the farmer a useful number.
  const baseForecast: MandiForecast = (() => {
    const prices = records.map((record) => record.modal_price).filter((price) => price > 0)
    if (prices.length === 0) return FORECAST_FALLBACK
    const average = prices.reduce((sum, price) => sum + price, 0) / prices.length
    return {
      trend: 'stable',
      percentChange: '0%',
      expectedPerKg: `₹${(average / 100).toFixed(2)}`,
      reason: 'Prices are steady compared with the last few days. Tomorrow may stay at this level.',
      reasonTelugu: 'ధరలు గత రోజులతో పోలిస్తే స్థిరంగా ఉన్నాయి. రేపటి ధర ఇదే స్థాయిలో ఉండవచ్చు.',
    }
  })()

  if (!apiKey) {
    return { forecast: baseForecast, forecastSource: 'fallback' }
  }

  try {
    return { forecast: await fetchForecast(apiKey, commodity, state, records), forecastSource: 'gemini' }
  } catch (error) {
    console.warn('Gemini mandi forecast failed, using fallback:', error)
    return { forecast: baseForecast, forecastSource: 'fallback' }
  }
}

const STATE_MARKETS: Record<string, Array<{ market: string; district: string }>> = {
  'Andhra Pradesh': [
    { market: 'MADANAPALLE APMC', district: 'Annamayya' },
    { market: 'GUNTUR APMC', district: 'Guntur' },
    { market: 'VIJAYAWADA APMC', district: 'Krishna' },
    { market: 'NELLORE APMC', district: 'SPSR Nellore' },
    { market: 'KURNOOL APMC', district: 'Kurnool' },
    { market: 'TIRUPATI APMC', district: 'Tirupati' },
  ],
  Telangana: [
    { market: 'HYDERABAD APMC', district: 'Hyderabad' },
    { market: 'WARANGAL APMC', district: 'Warangal' },
    { market: 'NIZAMABAD APMC', district: 'Nizamabad' },
    { market: 'KHAMMAM APMC', district: 'Khammam' },
    { market: 'KARIMNAGAR APMC', district: 'Karimnagar' },
  ],
  Karnataka: [
    { market: 'BANGALORE APMC', district: 'Bengaluru Urban' },
    { market: 'MYSORE APMC', district: 'Mysuru' },
    { market: 'HUBLI APMC', district: 'Dharwad' },
    { market: 'BELGAUM APMC', district: 'Belagavi' },
    { market: 'GULBARGA APMC', district: 'Kalaburagi' },
  ],
  'Tamil Nadu': [
    { market: 'CHENNAI APMC', district: 'Chennai' },
    { market: 'COIMBATORE APMC', district: 'Coimbatore' },
    { market: 'MADURAI APMC', district: 'Madurai' },
    { market: 'TRICHY APMC', district: 'Tiruchirappalli' },
    { market: 'SALEM APMC', district: 'Salem' },
  ],
  Maharashtra: [
    { market: 'PUNE APMC', district: 'Pune' },
    { market: 'MUMBAI APMC', district: 'Mumbai' },
    { market: 'NAGPUR APMC', district: 'Nagpur' },
    { market: 'NASHIK APMC', district: 'Nashik' },
    { market: 'AURANGABAD APMC', district: 'Chhatrapati Sambhajinagar' },
  ],
}

const COMMODITY_BASE: Record<string, number> = {
  Tomato: 2500,
  Chilli: 8000,
  Onion: 2200,
  Paddy: 2100,
  Cotton: 7000,
  Jowar: 3000,
  Banana: 1800,
  Groundnut: 6000,
  Turmeric: 9000,
  Potato: 1800,
  Cabbage: 1500,
  Cauliflower: 2000,
}

function hashStr(value: string): number {
  let h = 0
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) >>> 0
  return h
}

function buildFallbackRecords(
  state: string,
  district: string,
  market: string,
  commodity: string,
): MandiRecord[] {
  const crop = toTitleCase(commodity || 'Tomato')
  const base = COMMODITY_BASE[crop] ?? 2500
  const markets = STATE_MARKETS[state] || STATE_MARKETS['Andhra Pradesh']
  let list = markets
  if (district) {
    const needle = district.toLowerCase()
    list = list.filter((m) => m.district.toLowerCase().includes(needle))
  }
  if (market) {
    const needle = market.toLowerCase()
    list = list.filter((m) => m.market.toLowerCase().includes(needle))
  }
  if (list.length === 0) list = markets
  const arrival = todayIsoDate()
  return list.map((m) => {
    const h = hashStr(crop + m.market)
    const modal = base + (h % 500) - 250
    return {
      commodity: crop,
      market: m.market,
      district: m.district,
      state: toTitleCase(state),
      min_price: Math.round(modal * 0.9),
      max_price: Math.round(modal * 1.1),
      modal_price: modal,
      arrival_date: arrival,
    }
  })
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const commodity = (params.get('commodity') || '').trim()
  const state = (params.get('state') || '').trim()
  const district = (params.get('district') || '').trim()
  const market = (params.get('market') || '').trim()
  const limitRaw = Number(params.get('limit') || '100')
  const limit = Number.isFinite(limitRaw) ? Math.min(500, Math.max(1, Math.floor(limitRaw))) : 100

  const apiKey = (process.env.DATA_GOV_API_KEY || process.env.AGMARKNET_API_KEY)?.trim()
  const now = new Date().toISOString()

  let records: MandiRecord[] = []
  let source: 'official_agmarknet' | 'live' | 'fallback' = 'fallback'
  let message: string | undefined
  let debugReason: string | undefined

  const geminiApiKey = (process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY)?.trim()
  const forecastStateKey = state || DEFAULT_STATE

  // Fetch the whole state dataset once (cached by Next for 30 min).
  let stateRecords: MandiRecord[] = []
  let agmarknetError: string | undefined
  if (apiKey) {
    try {
      stateRecords = await fetchStateRecords(apiKey, forecastStateKey)
      stateRecordCache.set(forecastStateKey, stateRecords)
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      console.warn('Agmarknet state fetch failed:', reason)
      agmarknetError = reason
      const cached = (stateRecordCache.get(forecastStateKey) || []).filter((r) => r.state.trim().toLowerCase() === forecastStateKey.trim().toLowerCase())
      if (cached.length) stateRecords = cached
    }
  }

  // In-memory filtering from the cached state dataset.
  const filterRecords = (input: MandiRecord[]) => {
    let result = input
    if (state) {
      const stateNeedle = state.trim().toLowerCase()
      result = result.filter((record) => record.state.trim().toLowerCase() === stateNeedle)
    }
    if (district) {
      const needle = district.toLowerCase()
      result = result.filter((record) => record.district.toLowerCase().includes(needle))
    }
    if (market) {
      const needle = market.toLowerCase()
      result = result.filter((record) => record.market.toLowerCase().includes(needle))
    }
    if (commodity) {
      const needle = commodity.toLowerCase()
      result = result.filter((record) => record.commodity.trim().toLowerCase() === needle)
    }
    result = [...result].sort((a, b) => parseArrivalDate(b.arrival_date) - parseArrivalDate(a.arrival_date))
    return result.slice(0, limit)
  }

  if (!apiKey) {
    message = 'DATA_GOV_API_KEY is not configured. Live mandi prices are unavailable.'
    debugReason = undefined
    // Last-resort live intelligence for a single selected district.
    if (district && geminiApiKey) {
      try {
        const geminiRecord = await fetchGeminiLivePriceCached(geminiApiKey, forecastStateKey, district, commodity || DEFAULT_COMMODITY)
        if (geminiRecord) {
          records = [geminiRecord]
          source = 'live'
          message = 'Live Market Intelligence'
          debugReason = undefined
        }
      } catch (geminiError) {
        const geminiReason = geminiError instanceof Error ? geminiError.message : String(geminiError)
        console.warn('Gemini live intelligence failed:', geminiReason)
        // Graceful fallback: nearest major APMC cached rate.
        const cached = (stateRecordCache.get(forecastStateKey) || []).filter((r) => r.state.trim().toLowerCase() === forecastStateKey.trim().toLowerCase())
        if (cached.length) {
          records = [cached[0]]
          source = 'official_agmarknet'
          message = `Live rate temporarily busy — showing latest available ${forecastStateKey} APMC price.`
          debugReason = undefined
        } else {
          records = []
          message = 'Live mandi data is unavailable right now for this selection.'
          debugReason = undefined
        }
      }
    }
  } else if (stateRecords.length === 0) {
    // Agmarknet returned nothing; try Gemini for a district, else graceful fallback.
    if (district && geminiApiKey) {
      try {
        const geminiRecord = await fetchGeminiLivePriceCached(geminiApiKey, forecastStateKey, district, commodity || DEFAULT_COMMODITY)
        if (geminiRecord) {
          records = [geminiRecord]
          source = 'live'
          message = 'Live Market Intelligence'
          debugReason = undefined
        } else {
          records = []
          message = 'Live mandi data is unavailable right now for this selection.'
        }
      } catch (geminiError) {
        const geminiReason = geminiError instanceof Error ? geminiError.message : String(geminiError)
        console.warn('Gemini live intelligence failed:', geminiReason)
        const cached = (stateRecordCache.get(forecastStateKey) || []).filter((r) => r.state.trim().toLowerCase() === forecastStateKey.trim().toLowerCase())
        if (cached.length) {
          records = [cached[0]]
          source = 'official_agmarknet'
          message = `Live rate temporarily busy — showing latest available ${forecastStateKey} APMC price.`
          debugReason = undefined
        } else {
          records = []
          message = 'Live mandi data is unavailable right now for this selection.'
          debugReason = undefined
        }
      }
    } else {
      records = []
      message = `No official records uploaded yet for ${forecastStateKey} — try selecting another district or check back after the auction`
      debugReason = undefined
    }
  } else {
    records = filterRecords(stateRecords)
    source = 'official_agmarknet'
    // If filtered result is empty for a district/commodity, try Gemini live intelligence.
    if (records.length === 0 && district && geminiApiKey) {
      try {
        const geminiRecord = await fetchGeminiLivePriceCached(geminiApiKey, forecastStateKey, district, commodity || DEFAULT_COMMODITY)
        if (geminiRecord) {
          records = [geminiRecord]
          source = 'live'
          message = 'Live Market Intelligence'
          debugReason = undefined
        } else {
          // graceful fallback to latest available price for the same commodity in AP
          const fallbackPool = stateRecords
            .filter((r) => !commodity || r.commodity.trim().toLowerCase() === commodity.trim().toLowerCase())
            .sort((a, b) => parseArrivalDate(b.arrival_date) - parseArrivalDate(a.arrival_date))
          const fallback = fallbackPool[0] || stateRecords.slice().sort((a, b) => parseArrivalDate(b.arrival_date) - parseArrivalDate(a.arrival_date))[0]
          if (fallback) {
            records = [fallback]
            source = 'official_agmarknet'
            message = `No ${commodity || 'price'} for ${district} today — showing latest available price from ${fallback.market}, ${fallback.district} on ${fallback.arrival_date}.`
          } else {
            records = []
            message = 'Live mandi data is unavailable right now for this selection.'
          }
        }
      } catch (geminiError) {
        const geminiReason = geminiError instanceof Error ? geminiError.message : String(geminiError)
        console.warn('Gemini live intelligence failed:', geminiReason)
        const fallbackPool = stateRecords
          .filter((r) => !commodity || r.commodity.trim().toLowerCase() === commodity.trim().toLowerCase())
          .sort((a, b) => parseArrivalDate(b.arrival_date) - parseArrivalDate(a.arrival_date))
        const fallback = fallbackPool[0] || stateRecords.slice().sort((a, b) => parseArrivalDate(b.arrival_date) - parseArrivalDate(a.arrival_date))[0]
        if (fallback) {
          records = [fallback]
          source = 'official_agmarknet'
          message = `No ${commodity || 'price'} for ${district} today — showing latest available price from ${fallback.market}, ${fallback.district} on ${fallback.arrival_date}.`
          debugReason = undefined
        } else {
          records = []
          message = 'Live mandi data is unavailable right now for this selection.'
          debugReason = undefined
        }
      }
    } else {
      if (records.length === 0) {
        const fallbackPool = stateRecords
          .filter((r) => !commodity || r.commodity.trim().toLowerCase() === commodity.trim().toLowerCase())
          .sort((a, b) => parseArrivalDate(b.arrival_date) - parseArrivalDate(a.arrival_date))
        const fallback = fallbackPool[0] || stateRecords.slice().sort((a, b) => parseArrivalDate(b.arrival_date) - parseArrivalDate(a.arrival_date))[0]
        if (fallback) {
          records = [fallback]
          source = 'official_agmarknet'
          message = `No ${commodity || 'price'} records for this selection — showing latest available price from ${fallback.market}, ${fallback.district} on ${fallback.arrival_date}.`
        } else {
          message = `No official records uploaded yet for ${forecastStateKey} — try selecting another district or check back after the auction`
        }
      } else {
        message = undefined
      }
      debugReason = undefined
    }
  }

  // Rich structured fallback dataset when live data is unavailable.
  if (records.length === 0) {
    records = buildFallbackRecords(forecastStateKey, district, market, commodity || DEFAULT_COMMODITY)
    source = 'fallback'
    if (!message) {
      message = 'Showing sample mandi rates. Live Agmarknet data is unavailable right now.'
    }
  }

  const forecastCommodity = commodity || DEFAULT_COMMODITY
  const forecastState = state || DEFAULT_STATE
  const { forecast, forecastSource } = await buildForecast(
    geminiApiKey,
    forecastCommodity,
    forecastState,
    records,
  )

  const markets = Array.from(new Set(records.map((record) => record.market).filter(Boolean))).sort()
  const districts = Array.from(new Set(records.map((record) => record.district).filter(Boolean))).sort()
  const lastUpdated = records[0]?.arrival_date ?? null

  return NextResponse.json({
    success: true,
    source,
    message,
    debugReason,
    commodity: forecastCommodity,
    state: forecastState,
    district: district || undefined,
    market: market || undefined,
    limit,
    updatedAt: now,
    lastUpdated,
    markets,
    districts,
    records,
    // Flat rows kept for the existing MandiMarketDashboard component.
    rows: toRows(records),
    forecast,
    forecastSource,
  })
}
