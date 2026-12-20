'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { RefreshCw, Package, TrendingUp, Wifi, MapPin } from 'lucide-react'

const MANDI_API_URL = '/api/mandi'
const POLL_MS = 30 * 1000

type MandiRow = { crop: string; price: string; market: string }

type MandiApiResponse = {
  success?: boolean
  source?: 'live' | 'official_agmarknet' | 'fallback'
  message?: string
  updatedAt?: string
  rows?: MandiRow[]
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
  const [source, setSource] = useState<'live' | 'fallback'>('fallback')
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
          cache: 'no-store',
        })
        const data = (await res.json().catch(() => null)) as MandiApiResponse | null
        if (!res.ok || !data || !Array.isArray(data.rows)) {
          throw new Error(`HTTP ${res.status}`)
        }
        if (!mountedRef.current) return
        setRows(data.rows)
        setSource(data.source === 'live' || data.source === 'official_agmarknet' ? 'live' : 'fallback')
        if (data.source === 'fallback' && data.message) {
          setFetchError(data.message)
        }
        setLastUpdated(formatNow({ hour: '2-digit', minute: '2-digit', second: '2-digit' }))
      } finally {
        clearTimeout(timeoutId)
      }
    } catch (err: unknown) {
      if (!mountedRef.current) return
      const message =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'network error'
      if ((err as { name?: string }).name === 'AbortError' || message.toLowerCase().includes('abort')) {
        setHttpError('Request timed out while fetching mandi prices.')
      } else {
        setHttpError(
          showNetworkError
            ? `Could not fetch mandi prices (${message}).`
            : `Could not fetch mandi prices (${message}).`,
        )
      }
      setLastUpdated(formatNow({ hour: '2-digit', minute: '2-digit', second: '2-digit' }))
    } finally {
      if (mountedRef.current) {
        setLoading(false)
        setRefreshLabel('Refresh')
      }
    }
  }

  useEffect(() => {
    mountedRef.current = true
    fetchMandiData()
    let timerId: ReturnType<typeof setTimeout> | undefined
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
            {source === 'live' ? 'Live' : 'Local'}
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
