'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { TrendingUp, TrendingDown, Minus, RefreshCw, MapPin, Sparkles, Sprout, ChevronRight } from 'lucide-react'
import { cropSlug } from '@/lib/mandi-detail'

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

type MandiForecast = {
  trend: 'up' | 'down' | 'stable'
  percentChange: string
  expectedPerKg: string
  reason?: string
  reasonTelugu: string
}

type MandiApiResponse = {
  success?: boolean
  source?: 'live' | 'official_agmarknet' | 'fallback'
  message?: string
  updatedAt?: string
  records?: MandiRecord[]
  forecast?: MandiForecast
  forecastSource?: 'gemini' | 'fallback'
}

const CROPS = [
  { commodity: 'Tomato', en: 'Tomato', te: 'టమోటా', emoji: '🍅' },
  { commodity: 'Onion', en: 'Onion', te: 'ఉల్లి', emoji: '🧅' },
  { commodity: 'Chilli', en: 'Chilli', te: 'మిరప', emoji: '🌶️' },
  { commodity: 'Ginger', en: 'Ginger', te: 'అల్లం', emoji: '🫚' },
  { commodity: 'Jowar', en: 'Jowar', te: 'జొన్న', emoji: '🌾' },
] as const

const STATE = 'Andhra Pradesh'
const SELECTED_CROP_KEY = 'freshfarm-mandi-crop'

function perKg(price: number): string {
  return `₹${(price / 100).toFixed(2)}`
}

function rupee(price: number): string {
  return `₹${price.toLocaleString('en-IN')}`
}

function toNumber(value: string): number {
  const parsed = Number(value.replace(/[^0-9.]/g, ''))
  return Number.isFinite(parsed) ? parsed : 0
}

function formatTime(iso: string): string {
  const date = new Date(iso)
  try {
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return date.toLocaleTimeString()
  }
}

/** Smooth curve through the points, so the trend line looks soft. */
function smoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`
  }
  return d
}

function Sparkline({ values, forecastValue }: { values: number[]; forecastValue: number }) {
  const series = useMemo(() => {
    const list = values.length > 0 ? [...values] : [0]
    if (forecastValue > 0) list.push(forecastValue)
    return list
  }, [values, forecastValue])

  const W = 300
  const H = 92
  const padX = 8
  const padY = 12
  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = max - min || 1

  const points = series.map((value, i) => ({
    x: padX + (i * (W - padX * 2)) / Math.max(1, series.length - 1),
    y: padY + (1 - (value - min) / span) * (H - padY * 2),
  }))
  const line = smoothPath(points)
  const area = `${line} L ${points[points.length - 1].x} ${H} L ${points[0].x} ${H} Z`
  const last = points[points.length - 1]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-24 w-full" role="img" aria-label="Price trend chart">
      <defs>
        <linearGradient id="mandi-spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#mandi-spark)" />
      <path
        d={line}
        fill="none"
        stroke="#15803D"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {last && <circle cx={last.x} cy={last.y} r="4.5" fill="#15803D" stroke="#fff" strokeWidth="2.5" />}
    </svg>
  )
}

export default function MandiLiveWidget() {
  const [commodity, setCommodity] = useState<string>(CROPS[0].commodity)
  const [records, setRecords] = useState<MandiRecord[]>([])
  const [forecast, setForecast] = useState<MandiForecast | null>(null)
  const [forecastSource, setForecastSource] = useState<'gemini' | 'fallback'>('fallback')
  const [source, setSource] = useState<'live' | 'fallback'>('fallback')
  const [updatedAt, setUpdatedAt] = useState<string | undefined>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const requestIdRef = useRef(0)
  const mountedRef = useRef(true)

  const load = useCallback(async (crop: string) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(null)
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 12000)
      try {
        const url = `/api/mandi?commodity=${encodeURIComponent(crop)}&state=${encodeURIComponent(STATE)}`
        const res = await fetch(url, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
          cache: 'no-store',
        })
        const data = (await res.json().catch(() => null)) as MandiApiResponse | null
        if (!res.ok || !data || !Array.isArray(data.records)) {
          throw new Error(`HTTP ${res.status}`)
        }
        if (!mountedRef.current || requestId !== requestIdRef.current) return
        setRecords(data.records)
        setForecast(data.forecast ?? null)
        setForecastSource(data.forecastSource === 'gemini' ? 'gemini' : 'fallback')
        setSource(data.source === 'live' || data.source === 'official_agmarknet' ? 'live' : 'fallback')
        setUpdatedAt(data.updatedAt)
        setHint(data.source === 'fallback' ? data.message ?? null : null)
      } finally {
        clearTimeout(timeoutId)
      }
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return
      setRecords([])
      setForecast(null)
      setError(
        err && typeof err === 'object' && 'name' in err && (err as { name?: string }).name === 'AbortError'
          ? 'Request timed out. Please refresh.'
          : 'Could not load mandi prices. Please refresh.',
      )
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Restore the crop the farmer looked at last time.
    try {
      const saved = localStorage.getItem(SELECTED_CROP_KEY)
      if (saved && CROPS.some((crop) => crop.commodity === saved)) setCommodity(saved)
    } catch {
      // Storage can be blocked. Keep the default crop.
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    load(commodity)
    return () => {
      mountedRef.current = false
    }
  }, [commodity, load])

  const kgValues = records.map((r) => r.modal_price / 100)
  const minKg = kgValues.length ? Math.min(...kgValues) : 0
  const maxKg = kgValues.length ? Math.max(...kgValues) : 0
  const expected = forecast ? toNumber(forecast.expectedPerKg) : 0

  const trend = forecast?.trend ?? 'stable'
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus

  return (
    <section className="rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
      {/* Title */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#15803D]">
            <Sprout className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold leading-tight tracking-tight text-gray-900">
              Mandi Prices
            </h2>
            <p className="mt-0.5 truncate text-xs text-gray-500">
              {commodity} · {STATE}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
              source === 'live'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                source === 'live' ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {source === 'live' ? 'Live' : 'Sample'}
          </span>
          <button
            type="button"
            onClick={() => load(commodity)}
            disabled={loading}
            aria-label="Refresh mandi prices"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition-colors hover:border-emerald-300 hover:text-[#15803D] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Crop buttons */}
      <div className="-mx-1 mt-5 flex gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {CROPS.map((crop) => {
          const active = crop.commodity === commodity
          return (
            <Link
              key={crop.commodity}
              href={`/mandi/${cropSlug(crop.commodity)}`}
              onClick={() => {
                setCommodity(crop.commodity)
                try {
                  localStorage.setItem(SELECTED_CROP_KEY, crop.commodity)
                } catch {
                  // Ignore storage errors.
                }
              }}
              aria-label={`Open ${crop.en} price details`}
              className={`flex shrink-0 flex-col items-center gap-1.5 rounded-2xl p-1 transition-all ${
                active ? 'bg-emerald-50' : ''
              }`}
            >
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl transition-all ${
                  active
                    ? 'bg-emerald-50 ring-2 ring-[#15803D]'
                    : 'bg-gray-50 ring-1 ring-gray-200'
                }`}
                aria-hidden="true"
              >
                {crop.emoji}
              </span>
              <span
                className={`text-[11px] font-bold ${active ? 'text-[#15803D]' : 'text-gray-500'}`}
              >
                {crop.en}
              </span>
            </Link>
          )
        })}
      </div>

      {/* Today price + forecast */}
      <div className="mt-5 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-100/60 p-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/80">
              Today
            </p>
            <p className="mt-1 text-3xl font-extrabold leading-none tracking-tight text-gray-900">
              {kgValues.length > 0 ? perKg((minKg + maxKg) * 50) : '—'}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-gray-500">₹ per kg</p>
            <p className="mt-1 text-[10px] text-gray-500">
              {minKg > 0 ? `${perKg(minKg * 100)} – ${perKg(maxKg * 100)}` : 'Waiting for prices'}
            </p>
          </div>

          <div className="border-l border-emerald-200 pl-3">
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700/80">
              <Sparkles className="h-3 w-3" />
              Tomorrow AI
            </p>
            <p className="mt-1 text-3xl font-extrabold leading-none tracking-tight text-[#15803D]">
              {forecast?.expectedPerKg || '—'}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-gray-500">₹ per kg</p>
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#15803D] px-2 py-0.5 text-[11px] font-bold text-white">
              <TrendIcon className="h-3 w-3" />
              {forecast?.percentChange || '—'}
            </span>
          </div>
        </div>

        {/* Sparkline */}
        <div className="mt-3 rounded-xl border border-emerald-200/70 bg-white/70 px-2 pb-1 pt-2">
          <Sparkline values={kgValues} forecastValue={expected} />
          <div className="flex items-center justify-between px-1 pb-1 text-[10px] font-semibold text-gray-500">
            <span className="truncate">{records.length > 0 ? records[0].market : 'Markets'}</span>
            <span className="text-[#15803D]">
              {forecastSource === 'gemini' ? 'AI forecast' : 'Tomorrow (est.)'}
            </span>
          </div>
        </div>
      </div>

      <p className="mt-3 rounded-2xl bg-emerald-50 px-3.5 py-3 text-xs leading-relaxed text-emerald-900">
        <span className="font-bold">Why this forecast: </span>
        {forecast?.reason || forecast?.reasonTelugu || "Loading tomorrow's estimate..."}
      </p>

      {error && (
        <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] text-amber-800">
          {hint}
        </p>
      )}

      <Link
        href={`/mandi/${cropSlug(commodity)}`}
        className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-2.5 text-xs font-bold text-[#15803D] transition-colors hover:bg-emerald-50"
      >
        Full price trends, graph and sowing date
        <ChevronRight className="h-4 w-4 shrink-0" />
      </Link>

      {/* Market list */}
      <div className="mt-4">
        <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-gray-400">
          <span>Market</span>
          <span>Quintal · ₹/kg</span>
        </div>

        {loading && records.length === 0 ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-gray-100" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <p className="rounded-xl bg-gray-50 px-3 py-5 text-center text-xs text-gray-500">
            No mandi records for this crop right now.
          </p>
        ) : (
          <ul className={`divide-y divide-gray-100 transition-opacity ${loading ? 'opacity-50' : ''}`}>
            {records.map((record) => (
              <li
                key={`${record.market}-${record.arrival_date}-${record.modal_price}`}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-[13px] font-bold text-gray-900">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                    {record.market}
                  </p>
                  <p className="truncate pl-5 text-[11px] text-gray-500">
                    {record.district || record.state}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-extrabold text-gray-900">{rupee(record.modal_price)}</p>
                  <p className="text-[11px] font-semibold text-[#15803D]">
                    {perKg(record.modal_price)}/kg
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-gray-100 pt-2 text-[10px] text-gray-400">
        <span>Source: Agmarknet · {STATE}</span>
        <span>Updated {updatedAt ? formatTime(updatedAt) : '—'}</span>
      </div>
    </section>
  )
}
