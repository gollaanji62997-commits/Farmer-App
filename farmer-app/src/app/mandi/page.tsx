'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import PriceAdvisoryCard from '@/components/mandi/PriceAdvisoryCard'
import { INDIAN_DISTRICTS, INDIAN_STATES } from '@/data/indianDistricts'

type MandiRecord = {
  commodity: string
  market: string
  district: string
  state: string
  min_price: number
  max_price: number
  modal_price: number
  arrival_date: string
}

type MandiApiResponse = {
  success?: boolean
  source?: 'official_agmarknet' | 'live' | 'fallback'
  message?: string
  debugReason?: string
  lastUpdated?: string | null
  markets?: string[]
  districts?: string[]
  records?: MandiRecord[]
}

const STATES = INDIAN_STATES

const AP_MAJOR_CROPS = [
  'Paddy',
  'Cotton',
  'Chilli',
  'Tomato',
  'Onion',
  'Jowar',
  'Sorghum',
  'Groundnut',
  'Maize',
  'Bengal Gram',
  'Red Gram',
  'Arhar',
  'Black Gram',
  'Green Gram',
  'Turmeric',
  'Banana',
  'Mango',
  'Sugarcane',
  'Tamarind',
  'Potato',
  'Brinjal',
  'Okra',
  'Bhindi',
  'Cauliflower',
  'Cabbage',
  'Ginger',
  'Garlic',
  'Coriander',
  'Sunflower',
  'Castor',
  'Cashew',
  'Coconut',
]

type Unit = 'quintal' | '10kg' | 'kg'
const UNITS: { key: Unit; label: string; divisor: number }[] = [
  { key: 'quintal', label: '₹/Quintal', divisor: 1 },
  { key: '10kg', label: '₹/10 kg', divisor: 10 },
  { key: 'kg', label: '₹/kg', divisor: 100 },
]

function formatPrice(value: number, divisor: number): string {
  const converted = value / divisor
  if (divisor === 100) return `₹${converted.toFixed(2)}`
  if (divisor === 10) return `₹${converted.toFixed(2)}`
  return `₹${Math.round(converted).toLocaleString('en-IN')}`
}

function formatArrivalDate(value: string): string {
  const parts = value.split('/')
  if (parts.length === 3) {
    const [d, m, y] = parts.map(Number)
    if (d && m && y) {
      return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    }
  }
  return value
}

export default function MandiMarketsPage() {
  const [state, setState] = useState('Andhra Pradesh')
  const [district, setDistrict] = useState('')
  const [marketQuery, setMarketQuery] = useState('')
  const [market, setMarket] = useState('')
  const [commodity, setCommodity] = useState('Tomato')
  const [unit, setUnit] = useState<Unit>('quintal')
  const [limit, setLimit] = useState(500)
  const [commodityOptions, setCommodityOptions] = useState<string[]>([])

  const [records, setRecords] = useState<MandiRecord[]>([])
  const [markets, setMarkets] = useState<string[]>([])
  const [districts, setDistricts] = useState<string[]>([])
  const [source, setSource] = useState<'official_agmarknet' | 'live' | 'fallback'>('fallback')
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [debugReason, setDebugReason] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsError, setGpsError] = useState<string | null>(null)

  const unitInfo = UNITS.find((u) => u.key === unit) ?? UNITS[0]

  const load = useCallback(async () => {
    setLoading(true)
    setMessage(null)
    setDebugReason(null)
    try {
      const qs = new URLSearchParams()
      if (state) qs.set('state', state)
      if (district) qs.set('district', district)
      if (market) qs.set('market', market)
      if (commodity) qs.set('commodity', commodity)
      qs.set('limit', String(limit))
      const res = await fetch(`/api/mandi?${qs.toString()}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })
      const data = (await res.json().catch(() => null)) as MandiApiResponse | null
      if (!res.ok || !data) throw new Error(`HTTP ${res.status}`)
      const incomingRecords = Array.isArray(data.records) ? data.records : []
      let filtered = incomingRecords
      if (state) {
        filtered = filtered.filter((record) => record.state.trim().toLowerCase() === state.trim().toLowerCase())
      }
      if (district) {
        const byDistrict = filtered.filter((record) => record.district.trim().toLowerCase() === district.trim().toLowerCase())
        if (byDistrict.length > 0) filtered = byDistrict
      }
      if (commodity) {
        const byCommodity = filtered.filter((record) => record.commodity.trim().toLowerCase() === commodity.trim().toLowerCase())
        if (byCommodity.length > 0) filtered = byCommodity
      }
      setRecords(filtered)
      setMarkets(Array.isArray(data.markets) ? data.markets : [])
      setDistricts(Array.isArray(data.districts) ? data.districts : [])
      setSource(data.source === 'official_agmarknet' || data.source === 'live' ? (data.source as any) : 'fallback')
      setLastUpdated(data.lastUpdated ?? null)
      setMessage(data.message ?? null)
      setDebugReason(data.debugReason ?? null)
    } catch (err) {
      setRecords([])
      setMarkets([])
      setDistricts([])
      setMessage('Could not load mandi prices.')
      setDebugReason(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [state, district, market, commodity, limit])

  useEffect(() => {
    load()
  }, [state, district, market, commodity, limit])

  const filteredMarkets = useMemo(() => {
    const needle = marketQuery.trim().toLowerCase()
    if (!needle) return markets
    return markets.filter((m) => m.toLowerCase().includes(needle))
  }, [markets, marketQuery])

  const localDistricts = useMemo(() => INDIAN_DISTRICTS[state] ?? [], [state])

  useEffect(() => {
    let cancelled = false
    const loadCommodities = async () => {
      try {
        const qs = new URLSearchParams()
        if (state) qs.set('state', state)
        qs.set('limit', '500')
        const res = await fetch(`/api/mandi?${qs.toString()}`, {
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        })
        const data = (await res.json().catch(() => null)) as MandiApiResponse | null
        const incoming = Array.isArray(data?.records) ? data.records : []
        const fromApi = incoming
          .map((r) => String((r as MandiRecord).commodity || '').trim())
          .filter(Boolean)
        const merged = Array.from(new Set([...AP_MAJOR_CROPS, ...fromApi])).sort((a, b) =>
          a.localeCompare(b),
        )
        if (!cancelled) setCommodityOptions(merged)
      } catch {
        if (!cancelled) {
          setCommodityOptions(Array.from(new Set(AP_MAJOR_CROPS)).sort((a, b) => a.localeCompare(b)))
        }
      }
    }
    loadCommodities()
    return () => {
      cancelled = true
    }
  }, [state])



  const useGps = useCallback(async () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by this browser.')
      return
    }
    setGpsLoading(true)
    setGpsError(null)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords
          const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          const res = await fetch(url, { headers: { Accept: 'application/json' } })
          const data = await res.json()
          const addr = data?.address || {}
          const detectedState = addr.state || addr.region
          const detectedDistrict = addr.state_district || addr.county || addr.city_district
          const matchedState = STATES.find((s) => s.toLowerCase() === String(detectedState || '').toLowerCase())
          if (matchedState) setState(matchedState)
          else if (detectedState) setState(detectedState)
          if (detectedDistrict) setDistrict(detectedDistrict)
          else setDistrict('')
          setMarket('')
          setMarketQuery('')
        } catch (err) {
          setGpsError('Could not detect location.')
        } finally {
          setGpsLoading(false)
        }
      },
      (err) => {
        setGpsError(err.message || 'Location permission denied.')
        setGpsLoading(false)
      },
    )
  }, [])

  const isLive = source === 'official_agmarknet' || source === 'live'

  return (
    <div className="min-h-screen bg-[#F2F7F4] pb-24 text-gray-900">
      <div className="mx-auto w-full max-w-4xl px-4 pt-4">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-100 bg-white text-gray-700 shadow-sm"
          >
            ←
          </Link>
          <h1 className="text-xl font-extrabold">Mandi Market Prices</h1>
        </div>

        <section className="mt-4 rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-sm">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-xs font-bold text-gray-600">
              State
              <select
                value={state}
                onChange={(e) => {
                  setState(e.target.value)
                  setDistrict('')
                  setMarket('')
                  setMarketQuery('')
                }}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              >
                {STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold text-gray-600">
              District
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 pr-8 text-sm"
              >
                <option value="">All Districts (Overview)</option>
                {localDistricts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDistrict('')}
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${
                    district === ''
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      : 'border-gray-200 bg-white text-gray-600'
                  }`}
                >
                  All Districts Overview
                </button>
                <span className="text-[10px] text-gray-400">
                  {localDistricts.length} districts in {state}
                </span>
              </div>
            </label>
            <label className="text-xs font-bold text-gray-600">
              Commodity
              <select
                value={commodity}
                onChange={(e) => setCommodity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              >
                {['', ...commodityOptions].map((c) => (
                  <option key={c || 'all'} value={c}>
                    {c || 'All commodities'}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold text-gray-600">
              Records limit
              <input
                type="number"
                min={1}
                max={500}
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value) || 100)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="mt-3">
            <label className="text-xs font-bold text-gray-600">
              Market search
              <input
                value={marketQuery}
                onChange={(e) => setMarketQuery(e.target.value)}
                placeholder="Search APMC market"
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {filteredMarkets.slice(0, 40).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMarket(m)}
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${
                    market === m
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      : 'border-gray-200 bg-white text-gray-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            {market && (
              <p className="mt-2 text-xs text-gray-500">
                Selected market: <span className="font-bold">{market}</span>{' '}
                <button
                  type="button"
                  onClick={() => setMarket('')}
                  className="text-emerald-700 underline"
                >
                  clear
                </button>
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={useGps}
              disabled={gpsLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 disabled:opacity-50"
            >
              {gpsLoading ? 'Detecting...' : 'Use My Location (GPS)'}
            </button>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Refresh Live Rates'}
            </button>
            <div className="flex rounded-full border border-gray-200 bg-white p-0.5 text-xs font-bold">
              {UNITS.map((u) => (
                <button
                  key={u.key}
                  type="button"
                  onClick={() => setUnit(u.key)}
                  className={`rounded-full px-3 py-1 ${
                    unit === u.key ? 'bg-[#15803D] text-white' : 'text-gray-500'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
          {gpsError && <p className="mt-2 text-xs text-rose-600">{gpsError}</p>}
        </section>

        <section className="mt-4 rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-gray-900">Live official prices</h2>
            {isLive && lastUpdated && (
              <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                Official Agmarknet APMC • {formatArrivalDate(lastUpdated)}
              </span>
            )}
          </div>

          {message && (
            <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {message}
            </p>
          )}
          {debugReason && !isLive && (
            <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {debugReason}
            </p>
          )}

          {loading && records.length === 0 ? (
            <div className="mt-3 space-y-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <p className="mt-3 rounded-xl bg-gray-50 px-3 py-5 text-center text-xs text-gray-500">
              {`No official mandi records available for ${state} right now. Try another district or check back after the auction.`}
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left py-3 px-3 text-xs font-semibold text-gray-500 uppercase">Commodity</th>
                    <th className="text-left py-3 px-3 text-xs font-semibold text-gray-500 uppercase">Market</th>
                    <th className="text-left py-3 px-3 text-xs font-semibold text-gray-500 uppercase">District</th>
                    <th className="text-right py-3 px-3 text-xs font-semibold text-gray-500 uppercase">Min</th>
                    <th className="text-right py-3 px-3 text-xs font-semibold text-gray-500 uppercase">Modal</th>
                    <th className="text-right py-3 px-3 text-xs font-semibold text-gray-500 uppercase">Max</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {records.map((r, i) => (
                    <tr key={`${r.market}-${r.commodity}-${i}`} className="hover:bg-gray-50/50">
                      <td className="py-3 px-3 font-medium text-gray-900">{r.commodity}</td>
                      <td className="py-3 px-3 text-gray-700">{r.market}</td>
                      <td className="py-3 px-3 text-gray-500">{r.district}</td>
                      <td className="py-3 px-3 text-right text-gray-900">
                        {formatPrice(r.min_price, unitInfo.divisor)}
                      </td>
                      <td className="py-3 px-3 text-right font-extrabold text-[#15803D]">
                        {formatPrice(r.modal_price, unitInfo.divisor)}
                      </td>
                      <td className="py-3 px-3 text-right text-gray-900">
                        {formatPrice(r.max_price, unitInfo.divisor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {records.length > 0 && (
            <p className="mt-3 text-[10px] text-gray-400">
              Source: Agmarknet · {state || 'India'} · {records.length} records
            </p>
          )}
        </section>

        {records.length > 0 && (
          <section className="mt-4 rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-extrabold text-gray-900">Sell vs Hold Advisory</h2>
            <div className="mt-3">
              <PriceAdvisoryCard records={records} />
            </div>
          </section>
        )}
      </div>
    </div>
  )
}