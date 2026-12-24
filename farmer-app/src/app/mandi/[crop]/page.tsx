'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import PriceAdvisoryCard from '@/components/mandi/PriceAdvisoryCard'
import {
  ArrowLeft,
  Bell,
  BellRing,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  MapPin,
  Share2,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Minus,
} from 'lucide-react'
import {
  FOLLOW_KEY_PREFIX,
  SOWING_KEY_PREFIX,
  buildHistory,
  findCrop,
  type PriceDay,
} from '@/lib/mandi-detail'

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
  reasonTelugu?: string
}

type MandiApiResponse = {
  success?: boolean
  source?: 'live' | 'official_agmarknet' | 'fallback'
  message?: string
  debugReason?: string
  records?: MandiRecord[]
  forecast?: MandiForecast
  forecastSource?: 'gemini' | 'fallback'
}

const STATE = 'Andhra Pradesh'
type Unit = 'quintal' | '10kg' | '1kg'

const UNITS: Array<{ key: Unit; label: string; short: string; divisor: number }> = [
  { key: 'quintal', label: 'Quintal', short: 'quintal', divisor: 1 },
  { key: '10kg', label: '10 kg', short: '10 kg', divisor: 10 },
  { key: '1kg', label: '1 kg', short: 'kg', divisor: 100 },
]

function formatPrice(value: number, divisor: number): string {
  const converted = value / divisor
  if (divisor === 100) return `₹${converted.toFixed(2)}`
  return `₹${Math.round(converted).toLocaleString('en-IN')}`
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function parseArrivalParts(value: string): { day: number; month: number; year: number } | null {
  const parts = value.split('/')
  if (parts.length === 3) {
    const [day, month, year] = parts.map((part) => Number(part))
    if (day && month && year) return { day, month, year }
  }
  const isoParts = value.split('-').map(Number)
  if (isoParts.length === 3 && isoParts[0] > 1000) {
    const [year, month, day] = isoParts
    if (day && month && year) return { day, month, year }
  }
  return null
}

function formatArrivalDate(value: string): string {
  const parts = parseArrivalParts(value)
  if (!parts) return value
  return new Date(parts.year, parts.month - 1, parts.day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatArrivalShort(value: string): string {
  const parts = parseArrivalParts(value)
  if (!parts) return value
  return new Date(parts.year, parts.month - 1, parts.day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

/** Two-line chart with left price axis and bottom date axis. */
function DualLineChart({ days }: { days: PriceDay[] }) {
  const W = 340
  const H = 190
  const padLeft = 46
  const padRight = 12
  const padTop = 16
  const padBottom = 28

  const maxValues = days.map((d) => d.max)
  const minValues = days.map((d) => d.min)
  const high = Math.max(...maxValues, 1)
  const low = Math.min(...minValues, 0)
  const span = high - low || 1

  const x = (index: number) =>
    padLeft + (index * (W - padLeft - padRight)) / Math.max(1, days.length - 1)
  const y = (value: number) =>
    padTop + (1 - (value - low) / span) * (H - padTop - padBottom)

  const linePath = (values: number[], smooth: boolean) => {
    const points = values.map((value, index) => ({ x: x(index), y: y(value) }))
    if (points.length === 0) return ''
    if (!smooth) return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
    let d = `M ${points[0].x} ${points[0].y}`
    for (let i = 0; i < points.length - 1; i += 1) {
      const p1 = points[i]
      const p2 = points[i + 1]
      const cx = (p1.x + p2.x) / 2
      d += ` C ${cx} ${p1.y}, ${cx} ${p2.y}, ${p2.x} ${p2.y}`
    }
    return d
  }

  const ticks = [high, low + span / 2, low]
  const maxPath = linePath(maxValues, true)
  const minPath = linePath(minValues, true)
  const area = `${maxPath} L ${x(days.length - 1)} ${H - padBottom} L ${x(0)} ${H - padBottom} Z`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Minimum and maximum price chart">
      <defs>
        <linearGradient id="chart-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {ticks.map((tick) => (
        <g key={`tick-${tick}`}>
          <line
            x1={padLeft}
            x2={W - padRight}
            y1={y(tick)}
            y2={y(tick)}
            stroke="#E5E7EB"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <text x={padLeft - 6} y={y(tick) + 3} textAnchor="end" fontSize="8.5" fill="#9CA3AF" fontWeight="600">
            ₹{Math.round(tick).toLocaleString('en-IN')}
          </text>
        </g>
      ))}

      <path d={area} fill="url(#chart-area)" />
      <path d={maxPath} fill="none" stroke="#15803D" strokeWidth="2.6" strokeLinecap="round" />
      <path d={minPath} fill="none" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round" />

      {days.map((day, index) => (
        <g key={day.iso}>
          <circle cx={x(index)} cy={y(day.max)} r="2.8" fill="#15803D" />
          <circle cx={x(index)} cy={y(day.min)} r="2.8" fill="#F59E0B" />
          {(index % 2 === 0 || index === days.length - 1) && (
            <text
              x={x(index)}
              y={H - 8}
              textAnchor="middle"
              fontSize="8.5"
              fill="#9CA3AF"
              fontWeight="600"
            >
              {day.label}
            </text>
          )}
        </g>
      ))}

    </svg>
  )
}

export default function MandiCropPage({ params }: { params: { crop: string } }) {
  const router = useRouter()
  const crop = findCrop(params.crop)
  const slug = crop?.slug ?? params.crop.toLowerCase()

  const [records, setRecords] = useState<MandiRecord[]>([])
  const [forecast, setForecast] = useState<MandiForecast | null>(null)
  const [forecastSource, setForecastSource] = useState<'gemini' | 'fallback'>('fallback')
  const [source, setSource] = useState<'live' | 'fallback'>('fallback')
  const [hint, setHint] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [unit, setUnit] = useState<Unit>('quintal')
  const [showAll, setShowAll] = useState(false)
  const [following, setFollowing] = useState(false)
  const [sowingDate, setSowingDate] = useState('')
  const [shareNote, setShareNote] = useState<string | null>(null)
  const dateInputRef = useRef<HTMLInputElement>(null)

  // Saved sowing date and follow state live in localStorage.
  useEffect(() => {
    try {
      setSowingDate(localStorage.getItem(`${SOWING_KEY_PREFIX}${slug}`) ?? '')
      setFollowing(localStorage.getItem(`${FOLLOW_KEY_PREFIX}${slug}`) === '1')
    } catch {
      // Storage can be blocked in private mode. The page still works.
    }
  }, [slug])

  const load = useCallback(async () => {
    if (!crop) return
    setLoading(true)
    setFailed(false)
    try {
      const url = `/api/mandi?commodity=${encodeURIComponent(crop.commodity)}&state=${encodeURIComponent(STATE)}`
      const res = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
      const data = (await res.json().catch(() => null)) as MandiApiResponse | null
      if (!res.ok || !data || !Array.isArray(data.records)) throw new Error(`HTTP ${res.status}`)
      const stateFiltered = data.records.filter((record) => record.state.trim().toLowerCase() === STATE.trim().toLowerCase())
      setRecords(stateFiltered)
      setForecast(data.forecast ?? null)
      setForecastSource(data.forecastSource === 'gemini' ? 'gemini' : 'fallback')
      setSource(data.source === 'live' || data.source === 'official_agmarknet' ? 'live' : 'fallback')
      setHint(data.message ?? null)
    } catch {
      setRecords([])
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [crop])

  useEffect(() => {
    load()
  }, [load])

  const mainMarket = records[0]
  const marketName = mainMarket?.market ?? 'Madanapalle'
  const marketDistrict = mainMarket?.district ?? 'Annamayya'

  const days = useMemo(() => {
    if (!crop) return []
    const today = mainMarket
      ? {
          min: mainMarket.min_price,
          max: mainMarket.max_price,
          modal: mainMarket.modal_price,
        }
      : null
    return buildHistory(crop, today, 7, source === 'live' ? mainMarket?.arrival_date : undefined)
  }, [crop, mainMarket, source])

  const visibleDays = useMemo(() => {
    const list = [...days].reverse()
    return showAll ? list : list.slice(0, 4)
  }, [days, showAll])

  const unitInfo = UNITS.find((item) => item.key === unit) ?? UNITS[0]

  const toggleFollow = () => {
    const next = !following
    setFollowing(next)
    try {
      localStorage.setItem(`${FOLLOW_KEY_PREFIX}${slug}`, next ? '1' : '0')
    } catch {
      // Ignore storage errors.
    }
  }

  const openDatePicker = () => {
    const input = dateInputRef.current
    if (!input) return
    if (typeof input.showPicker === 'function') input.showPicker()
    else input.click()
  }

  const saveSowingDate = (value: string) => {
    setSowingDate(value)
    try {
      if (value) localStorage.setItem(`${SOWING_KEY_PREFIX}${slug}`, value)
      else localStorage.removeItem(`${SOWING_KEY_PREFIX}${slug}`)
    } catch {
      // Ignore storage errors.
    }
  }

  const share = async () => {
    if (!crop) return
    const today = days[days.length - 1]
    const range = today
      ? `₹${today.min.toLocaleString('en-IN')} – ₹${today.max.toLocaleString('en-IN')} per quintal`
      : 'live prices'
    const url = typeof window !== 'undefined' ? window.location.href : ''
    const text = `${crop.en} mandi price today: ${range} at ${marketName} mandi. See live prices on FreshFarm AI.`
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: `${crop.en} mandi price`, text, url })
        return
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener')
    } catch {
      setShareNote('Sharing was cancelled. You can send the price from WhatsApp.')
    }
  }

  if (!crop) {
    return (
      <div className="min-h-screen bg-[#F2F7F4] px-4 pt-10 text-center">
        <p className="text-sm font-bold text-gray-800">This crop is not in the mandi list.</p>
        <Link href="/" className="mt-3 inline-block text-sm font-bold text-[#15803D] underline">
          Go back to home
        </Link>
      </div>
    )
  }

  const trend = forecast?.trend ?? 'stable'
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus
  const lastDay = days[days.length - 1]
  const prevDay = days[days.length - 2]

  return (
    <div className="min-h-screen bg-[#F2F7F4] pb-24 text-gray-900">
      <div className="mx-auto w-full max-w-md px-4 pt-4">
        {/* Header */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-100 bg-white text-gray-700 shadow-sm transition-colors hover:text-[#15803D]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-2xl ring-2 ring-emerald-100">
            {crop.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-extrabold leading-tight tracking-tight">{crop.en}</h1>
            <p className="truncate text-[11px] font-medium text-gray-500">{crop.te} · {STATE}</p>
          </div>
          <button
            type="button"
            onClick={share}
            aria-label="Share this crop price"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-100 bg-white text-gray-700 shadow-sm transition-colors hover:text-[#15803D]"
          >
            <Share2 className="h-5 w-5" />
          </button>
        </div>

        {shareNote && (
          <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            {shareNote}
          </p>
        )}

        {/* Sowing date */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={openDatePicker}
            className="inline-flex flex-1 items-center justify-between gap-2 rounded-2xl border border-emerald-100 bg-white px-4 py-3 text-left shadow-sm transition-colors hover:border-emerald-300"
          >
            <span className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#15803D]" />
              <span className="text-xs font-bold text-gray-800">
                {sowingDate ? formatDate(sowingDate) : 'Select Sowing Date'}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 text-gray-400" />
          </button>
          <input
            ref={dateInputRef}
            type="date"
            value={sowingDate}
            onChange={(event) => saveSowingDate(event.target.value)}
            aria-label="Sowing date"
            className="sr-only"
          />
        </div>

        {/* Market + follow */}
        <section className="mt-4 rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#15803D]">
                <MapPin className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-gray-900">{marketName} mandi</p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-gray-500">
                  {marketDistrict} • {crop.distanceKm} km
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleFollow}
              aria-pressed={following}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                following
                  ? 'border border-emerald-200 bg-emerald-50 text-[#15803D]'
                  : 'bg-[#15803D] text-white hover:bg-[#166534]'
              }`}
            >
              {following ? <BellRing className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
              {following ? 'Following' : '+ Follow'}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-gradient-to-br from-emerald-50 to-green-100/60 p-3 text-center">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-700/80">Min</p>
              <p className="mt-0.5 text-sm font-extrabold text-gray-900">
                {lastDay ? formatPrice(lastDay.min, unitInfo.divisor) : '—'}
              </p>
            </div>
            <div className="border-x border-emerald-200/70">
              <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-700/80">Modal</p>
              <p className="mt-0.5 text-sm font-extrabold text-[#15803D]">
                {lastDay ? formatPrice(lastDay.modal, unitInfo.divisor) : '—'}
              </p>
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-700/80">Max</p>
              <p className="mt-0.5 text-sm font-extrabold text-gray-900">
                {lastDay ? formatPrice(lastDay.max, unitInfo.divisor) : '—'}
              </p>
            </div>
          </div>
          <p className="mt-2 text-center text-[10px] font-semibold text-gray-500">
            Per {unitInfo.short} ·{' '}
            {source === 'live' ? (
              <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                Official Agmarknet APMC • {formatArrivalDate(mainMarket?.arrival_date ?? '')}
              </span>
            ) : (
              'Live APMC data unavailable'
            )}
          </p>
        </section>

        {/* Sell vs Hold Advisory */}
        {records.length > 0 && (
          <section className="mt-4 rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
            <h2 className="text-sm font-extrabold tracking-tight text-gray-900">Sell vs Hold Advisory</h2>
            <div className="mt-3">
              <PriceAdvisoryCard records={records} />
            </div>
          </section>
        )}

        {/* Trend table */}
        <section className="mt-4 rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold tracking-tight text-gray-900">Price trends</h2>
            <div className="flex rounded-full border border-gray-200 bg-white p-0.5 text-[10px] font-bold">
              {UNITS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setUnit(item.key)}
                  aria-pressed={unit === item.key}
                  className={`rounded-full px-2 py-1 transition-colors ${
                    unit === item.key ? 'bg-[#15803D] text-white' : 'text-gray-500'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-b border-gray-100 pb-1.5 text-[9px] font-bold uppercase tracking-wider text-gray-400">
            <span>Date</span>
            <span className="flex gap-6">
              <span>Unit</span>
              <span>Price range</span>
            </span>
          </div>

          {loading && days.length === 0 ? (
            <div className="mt-2 space-y-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {visibleDays.map((day) => {
                const index = days.findIndex((item) => item.iso === day.iso)
                const older = index > 0 ? days[index - 1] : null
                const diff = older ? day.modal - older.modal : 0
                const up = diff > 0
                const same = diff === 0
                return (
                  <li key={day.iso} className="flex items-center justify-between gap-2 py-2.5">
                    <span className="w-16 shrink-0 text-[11px] font-bold text-gray-800">
                      {index === days.length - 1
                        ? source === 'live' && mainMarket?.arrival_date
                          ? formatArrivalShort(mainMarket.arrival_date)
                          : 'Today'
                        : day.label}
                    </span>
                    <span className="inline-flex shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[9px] font-bold text-gray-600">
                      {unitInfo.label}
                    </span>
                    <span className="flex-1 text-right text-[11px] font-bold text-gray-900">
                      {formatPrice(day.min, unitInfo.divisor)} – {formatPrice(day.max, unitInfo.divisor)}
                    </span>
                    {source === 'live' ? (
                      <span className="inline-flex w-11 shrink-0 items-center justify-end text-[10px] font-extrabold text-gray-400">
                        —
                      </span>
                    ) : (
                      <span
                        className={`inline-flex w-11 shrink-0 items-center justify-end gap-0.5 text-[10px] font-extrabold ${
                          same ? 'text-gray-400' : up ? 'text-emerald-600' : 'text-rose-500'
                        }`}
                      >
                        {same ? (
                          <Minus className="h-3 w-3" />
                        ) : up ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        {same ? '0%' : `${up ? '+' : ''}${Math.round((diff / (older?.modal || 1)) * 100)}%`}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {days.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAll((value) => !value)}
              className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-emerald-100 bg-emerald-50/60 py-2 text-[11px] font-bold text-[#15803D] transition-colors hover:bg-emerald-50"
            >
              {showAll ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {showAll ? 'Show less' : `Show more (${days.length - 4} more days)`}
            </button>
          )}

          {failed && (
            <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] text-amber-800">
              Live APMC data is temporarily unavailable. Please try again shortly.
            </p>
          )}
          {hint && (
            <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] text-amber-800">
              {hint}
            </p>
          )}
        </section>

        {/* Chart */}
        <section className="mt-4 rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold tracking-tight text-gray-900">Price graph</h2>
              <p className="text-[10px] font-medium text-gray-500">Last {days.length} days · ₹ per quintal</p>
            </div>
            <div className="flex flex-col gap-1 text-[9px] font-bold">
              <span className="flex items-center gap-1 text-[#15803D]">
                <span className="h-0.5 w-4 rounded bg-[#15803D]" /> Max
              </span>
              <span className="flex items-center gap-1 text-amber-600">
                <span className="h-0.5 w-4 rounded bg-amber-500" /> Min
              </span>
            </div>
          </div>
          <div className="mt-2">
            <DualLineChart days={days} />
          </div>
          {prevDay && lastDay && (
            <p className="mt-1 rounded-xl bg-emerald-50 px-3 py-2 text-[10px] font-semibold text-emerald-900">
              Max price moved{' '}
              {lastDay.max === prevDay.max
                ? 'sideways'
                : `${lastDay.max > prevDay.max ? 'up' : 'down'} ₹${Math.abs(
                    lastDay.max - prevDay.max,
                  ).toLocaleString('en-IN')} per quintal`}{' '}
              since {prevDay.label}.
            </p>
          )}
        </section>

        {/* Gemini forecast */}
        <section className="mt-4 rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold tracking-tight text-gray-900">
              <Sparkles className="h-4 w-4 text-[#15803D]" />
              Gemini AI Tomorrow Forecast
            </h2>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-[#15803D]">
              {forecastSource === 'gemini' ? 'AI' : 'Estimate'}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 rounded-2xl bg-gradient-to-br from-emerald-50 to-green-100/60 p-4">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-700/80">Tomorrow</p>
              <p className="mt-1 text-2xl font-extrabold leading-none tracking-tight text-[#15803D]">
                {forecast?.expectedPerKg || '—'}
              </p>
              <p className="mt-1 text-[10px] font-semibold text-gray-500">per kg</p>
            </div>
            <div className="border-l border-emerald-200 pl-3">
              <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-700/80">Trend</p>
              <p className="mt-1 flex items-center gap-1 text-lg font-extrabold text-gray-900">
                <TrendIcon
                  className={`h-4 w-4 ${
                    trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-rose-500' : 'text-gray-400'
                  }`}
                />
                {trend === 'up' ? 'Up' : trend === 'down' ? 'Down' : 'Stable'}
              </p>
              <span className="mt-1 inline-flex rounded-full bg-[#15803D] px-2 py-0.5 text-[10px] font-bold text-white">
                {forecast?.percentChange || '—'}
              </span>
            </div>
          </div>

          <p className="mt-3 rounded-2xl bg-emerald-50 px-3.5 py-3 text-xs leading-relaxed text-emerald-900">
            <span className="font-bold">Why: </span>
            {forecast?.reason || forecast?.reasonTelugu || 'Loading the AI estimate for tomorrow...'}
          </p>
          <p className="mt-2 text-[10px] text-gray-400">
            Forecast uses mandi prices and season. Check the mandi before you sell.
          </p>
        </section>

        <p className="mt-4 text-center text-[10px] text-gray-400">
          Source: Agmarknet · {STATE}
        </p>
      </div>
    </div>
  )
}
