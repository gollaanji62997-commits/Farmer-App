'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { RefreshCw, Package, TrendingUp, Wifi, MapPin } from 'lucide-react'
import { INDIAN_STATES, districtsForState } from '@/data/indianDistricts'

const MANDI_API_URL = '/api/mandi'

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
  modal_price_per_kg?: number
  price_per_kg?: number
}

type MandiApiResponse = {
  success?: boolean
  source?: string
  message?: string
  updatedAt?: string
  records?: MandiRecord[]
}

const COMMODITIES = ['Tomato', 'Groundnut', 'Jowar', 'Onion', 'Chilli']

function perKg(record: MandiRecord): number {
  if (typeof record.modal_price_per_kg === 'number') return record.modal_price_per_kg
  if (typeof record.price_per_kg === 'number') return record.price_per_kg
  return Math.round((record.modal_price / 100) * 100) / 100
}

export default function MandiMarketDashboard() {
  const [state, setState] = useState<string>('Andhra Pradesh')
  const [district, setDistrict] = useState<string>('Sri Sathya Sai')
  const [commodity, setCommodity] = useState<string>('All')
  const districtOptions = ['All', ...districtsForState(state)]
  const [records, setRecords] = useState<MandiRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [httpError, setHttpError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>('—')
  const mountedRef = useRef(true)

  const fetchMandiData = async () => {
    if (!mountedRef.current) return
    setLoading(true)
    setHttpError(null)
    try {
      const params = new URLSearchParams()
      params.set('state', state)
      if (district && district !== 'All') params.set('district', district)
      if (commodity && commodity !== 'All') params.set('commodity', commodity)

      const res = await fetch(`${MANDI_API_URL}?${params.toString()}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })
      const data = (await res.json().catch(() => null)) as MandiApiResponse | null
      if (!res.ok || !data || !Array.isArray(data.records)) {
        throw new Error(data?.message || `HTTP ${res.status}`)
      }
      if (!mountedRef.current) return
      setRecords(data.records)
      setLastUpdated(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }))
    } catch (err: unknown) {
      if (!mountedRef.current) return
      const message =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'network error'
      setHttpError(message)
      setRecords([])
      setLastUpdated(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }))
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    mountedRef.current = true
    fetchMandiData()
    return () => {
      mountedRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, district, commodity])

  return (
    <Card className="rounded-2xl border border-gray-100 shadow-sm bg-white overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-amber-400 to-amber-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-amber-100 border border-amber-200">
            <Package className="h-4 w-4 text-amber-700" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-lg font-bold text-gray-900">Live Mandi Rates & Low Stock</CardTitle>
            <p className="text-xs text-gray-500">AP & TS daily mandi rates / లైవ్ మండి ధరలు</p>
          </div>
          <Badge variant="outline" className="border-amber-200 text-amber-700 bg-amber-50/50 flex items-center gap-1.5">
            <Wifi className="h-3 w-3" />
            Live
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-600">రాష్ట్రం (State)</label>
            <select
              value={state}
              onChange={(e) => { setState(e.target.value); setDistrict('All') }}
              className="w-full h-10 rounded-xl border border-gray-200 px-2 text-sm text-gray-900"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-600">జిల్లా (District)</label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full h-10 rounded-xl border border-gray-200 px-2 text-sm text-gray-900"
            >
              {districtOptions.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-600">పంట (Commodity)</label>
            <select
              value={commodity}
              onChange={(e) => setCommodity(e.target.value)}
              className="w-full h-10 rounded-xl border border-gray-200 px-2 text-sm text-gray-900"
            >
              <option value="All">All / అన్నీ</option>
              {COMMODITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-gray-400">
          <div className="flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            <span className="truncate max-w-[160px]">Andhra Pradesh mandi rates</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <RefreshCw className="h-3 w-3" />
              Last updated: {lastUpdated}
            </span>
            <button
              type="button"
              onClick={() => fetchMandiData()}
              disabled={loading}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {httpError && <p className="text-xs text-red-600 bg-red-50 rounded-lg border border-red-200 p-2">{httpError}</p>}

        {loading && records.length === 0 ? (
          <div className="text-center py-6 text-gray-400 text-sm">Loading market prices...</div>
        ) : records.length === 0 ? (
          <div className="text-center py-6 text-gray-500 text-sm">
            ఈ ఫిల్టర్‌కు ఈరోజు మార్కెట్ డేటా అందుబాటులో లేదు. వేరే జిల్లా లేదా పంటను ఎంచుకోండి.
          </div>
        ) : (
          <div className="space-y-3">
            {records.map((record, index) => (
              <div key={`${record.market}-${record.commodity}-${index}`} className="rounded-xl border border-gray-100 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-gray-900">
                    {record.commodity} {record.variety ? `(${record.variety})` : ''}
                  </p>
                  <Badge variant="outline" className="border-amber-200 text-amber-700 bg-amber-50/50">
                    తేదీ: {record.arrival_date}
                  </Badge>
                </div>
                <p className="text-xs text-gray-600">
                  {record.market} & {record.district}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-emerald-700">₹{record.modal_price} / క్వింటాల్</span>
                  <span className="text-sm font-semibold text-emerald-600">₹{perKg(record).toFixed(2)} / కిలో</span>
                </div>
                <p className="text-xs text-gray-600">
                  కనిష్ట &amp; గరిష్ట: ₹{record.min_price} – ₹{record.max_price} / క్వింటాల్
                </p>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-gray-500 text-center">
          మూలం: ప్రభుత్వ Agmarknet (data.gov.in) లైవ్ డేటా
        </p>
      </CardContent>
    </Card>
  )
}
