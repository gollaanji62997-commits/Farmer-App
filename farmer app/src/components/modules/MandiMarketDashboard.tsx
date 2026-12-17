'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { RefreshCw, Package, TrendingUp, Wifi, MapPin } from 'lucide-react'

const MANDI_API_URL = 'https://api.data.gov.in/resource/9af80d2a-0d6f-42e5-a5c1-1f0b89d651a7?.format=json'
const POLL_MS = 30 * 1000

const FALLBACK_ROWS: { crop: string; price: string; region: string }[] = [
  { crop: 'Tomato', price: '₹25', region: 'MVP Rythu Bazaar' },
  { crop: 'Onion', price: '₹30', region: 'Anakapalle' },
  { crop: 'Rice', price: '₹45', region: 'Gajuwaka' },
]

type MandiRow = { crop: string; price: string; market: string }

type RawItem = Record<string, unknown>

function pickField(item: RawItem, ...keys: string[]) {
  for (const key of keys) {
    if (Object.hasOwn(item, key)) {
      const val = item[key]
      if (val != null && val !== '') return val
    }
  }
  return undefined
}

function toString(...vals: unknown[]): string {
  return String(vals[0] ?? '').trim()
}

function toPrice(value: unknown): string {
  if (value == null || value === '') return '₹0'
  const num = Number(value)
  return num ? `₹${num.toLocaleString('en-IN')}` : '₹0'
}

function firstArrayItem(value: unknown): unknown {
  if (Array.isArray(value) && (Array.isArray(value) ? value.length : 0)) return value[0]
  return undefined
}

function parseMandiResponse(data: unknown): MandiRow[] {
  const arr = (
    Array.isArray(data)
      ? data
      : data && typeof data === 'object'
      ? Array.isArray((data as RawItem).records)
        ? (data as RawItem).records
        : Array.isArray((data as RawItem).data)
        ? (data as RawItem).data
        : Array.isArray((data as RawItem).results)
        ? (data as RawItem).results
        : null
      : null) as unknown as unknown[] | null

  if (!arr || !(Array.isArray(arr) ? arr.length : 0)) {
    return (Array.isArray(FALLBACK_ROWS) ? FALLBACK_ROWS : []).map((r) => ({ crop: r.crop, price: r.price, market: r.region }))
  }

  return (Array.isArray(arr) ? arr : []).slice(0, 100).map((item, index) => {
    const record = item as RawItem
    const crop = toString(
      pickField(record, 'crop', 'product', 'commodity', 'lcommodity'),
      String(pickField(record, 'principalMarkets') ?? ''),
      firstArrayItem(String(pickField(record, 'principalMarkets') ?? '') as unknown as unknown[]),
      record.market_name && String(record.market_name).split(',')[0],
      `Crop ${index + 1}`,
    )
    const price = toPrice(
      pickField(record, 'price', 'modal_price', 'minimum_price', 'maximum_price', 'arrivals_price', 'price_per_quintal'),
    )
    const market = toString(
      pickField(record, 'market', 'market_name', 'district_markets', 'regional_market', 'city', 'retail_market', 'mandi'),
      firstArrayItem(String(pickField(record, 'district_markets') ?? '') as unknown as unknown[]),
      'Vizag Market',
    )
    return { crop, price, market }
  })
}

function formatNow(style: Intl.DateTimeFormatOptions) {
  try {
    return new Date().toLocaleTimeString('en-IN', style)
  } catch {
    return new Date().toLocaleTimeString()
  }
}

export default function MandiMarketDashboard() {
  const [rows, setRows] = useState<MandiRow[]>([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<string>('—')
  const [refreshLabel, setRefreshLabel] = useState<string>('Refresh')
  const [httpError, setHttpError] = useState<string | null>(null)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const mountedRef = useRef(true)

  const fetchMandiData = async (showNetworkError = false) => {
    if (!mountedRef.current) return
    setLoading(true)
    setHttpError(null)
    setFetchError(null)
    setRefreshLabel('Refreshing...')
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 12000)
      try {
        const res = await fetch(MANDI_API_URL, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }
        const json = await res.json()
        const parsed = parseMandiResponse(json)
        if (!mountedRef.current) return
        setRows(parsed)
        setLastUpdated(formatNow({ hour: '2-digit', minute: '2-digit', second: '2-digit' }))
        setFetchError(null)
      } finally {
        clearTimeout(timeoutId)
      }
    } catch (err: unknown) {
      if (!mountedRef.current) return
      const message = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : 'network error'
      if ((err as { name?: string }).name === 'AbortError' || message.toLowerCase().includes('abort')) {
        setHttpError('Request timed out while connecting to the mandi API.')
      } else {
        setHttpError(
          showNetworkError
            ? `Could not fetch live mandi data (${message}). Showing local fallback prices for Visakhapatnam markets.`
            : `Could not fetch live mandi data (${message}).`,
        )
      }
      setRows((Array.isArray(FALLBACK_ROWS) ? FALLBACK_ROWS : []).map((r) => ({ crop: r.crop, price: r.price, market: r.region })))
      setLastUpdated(formatNow({ hour: '2-digit', minute: '2-digit', second: '2-digit' }))
    } finally {
      if (mountedRef.current) {
        setLoading(false)
        setRefreshLabel('Refresh')
      }
    }
  }

  useEffect(() => {
    fetchMandiData()
    let timerId: ReturnType<typeof setInterval> | undefined
    let cancelled = false
    const schedule = () => {
      if (cancelled) return
      timerId = setTimeout(() => {
        fetchMandiData()
        schedule()
      }, POLL_MS)
    }
    schedule()
    return () => {
      cancelled = true
      if (timerId) clearTimeout(timerId)
      mountedRef.current = false
    }
  }, [])

  return (
    <Card className="rounded-2xl border border-gray-100 shadow-sm bg-white overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-amber-400 to-amber-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-amber-100 border border-amber-200">
            <Package className="h-4 w-4 text-amber-700" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-lg font-bold text-gray-900">Live Mandi Market Prices</CardTitle>
            <p className="text-xs text-gray-500">AP & TS daily mandi rates</p>
          </div>
          <Badge variant="outline" className="border-amber-200 text-amber-700 bg-amber-50/50 flex items-center gap-1.5">
            <Wifi className="h-3 w-3" />
            Live
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <div className="flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            <span className="truncate max-w-[160px]">Visakhapatnam markets: MVP Rythu Bazaar, Anakapalle, Gajuwaka</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <RefreshCw className="h-3 w-3" />
              Last updated: {lastUpdated}
            </span>
            <button
              type="button"
              onClick={() => fetchMandiData(true)}
              disabled={loading}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {refreshLabel}
            </button>
          </div>
        </div>

        {httpError && <p className="text-xs text-red-600 bg-red-50 rounded-lg border border-red-200 p-2">{httpError}</p>}
        {fetchError && !httpError && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg border border-amber-200 p-2">{fetchError}</p>}

        {loading && (Array.isArray(rows) ? rows.length : 0) === 0 ? (
          <div className="text-center py-6 text-gray-400 text-sm">Loading market prices...</div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-100">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Crop</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Price</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Market</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(Array.isArray(rows) ? rows : []).map((row, index) => (
                  <tr key={index} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-medium text-gray-900">{row.crop}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <TrendingUp className="h-3.5 w-3.5" />
                        {row.price}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{row.market}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
