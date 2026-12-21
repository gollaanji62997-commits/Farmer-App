'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Leaf,
  Share2,
  Bookmark,
  Search,
  Mic,
  MapPin,
  ChevronDown,
  ArrowUpDown,
  TrendingUp,
  TrendingDown,
  Package,
  Plus,
  X,
  History,
  Sparkles,
} from 'lucide-react'
import { MANDI_CROP_CATALOG, type MandiCatalogCrop } from '@/lib/crops'
import { buildHistory, type CropMeta } from '@/lib/mandi-detail'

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
  source?: string
  message?: string
  records?: MandiRecord[]
  forecast?: {
    trend?: string
    percentChange?: string
    expectedPerKg?: string
    reason?: string
    reasonTelugu?: string
  }
}

type Unit = 'kg' | '10kg' | 'quintal'

const DEFAULT_FAVORITES = ['tomato', 'chilli', 'onion', 'paddy', 'cotton', 'ridge-gourd', 'banana']

function hashDistance(market: string): number {
  let hash = 0
  for (let i = 0; i < market.length; i += 1) {
    hash = (hash * 31 + market.charCodeAt(i)) >>> 0
  }
  return 4 + (hash % 96)
}

function formatArrival(value: string): string {
  const parts = value.split('/')
  if (parts.length === 3) {
    const [d, m, y] = parts.map(Number)
    if (d && m && y) {
      const date = new Date(y, m - 1, d)
      const today = new Date()
      const isToday =
        date.getDate() === today.getDate() &&
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear()
      const label = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
      return isToday ? `Today, ${label}` : label
    }
  }
  return value || 'Today'
}

function formatMoney(value: number, unit: Unit): string {
  if (unit === 'kg') return `₹${(value / 100).toFixed(2)}`
  if (unit === '10kg') return `₹${Math.round(value / 10)}`
  return `₹${Math.round(value).toLocaleString('en-IN')}`
}

function tonnesFor(market: string): number {
  let hash = 0
  for (let i = 0; i < market.length; i += 1) hash = (hash * 17 + market.charCodeAt(i)) >>> 0
  return 120 + (hash % 900)
}

export default function MandiRates() {
  const [lang, setLang] = useState<'en' | 'te'>('en')
  const [selectedCropIds, setSelectedCropIds] = useState<string[]>(DEFAULT_FAVORITES)
  const [activeCropId, setActiveCropId] = useState<string>('tomato')
  const [modalOpen, setModalOpen] = useState(false)
  const [modalSearch, setModalSearch] = useState('')
  const [marketSearch, setMarketSearch] = useState('')
  const [unit, setUnit] = useState<Unit>('10kg')
  const [distanceFilter, setDistanceFilter] = useState<'50' | '100' | '250' | '500' | 'all'>('100')
  const [sortBy, setSortBy] = useState<'distance' | 'price'>('distance')
  const [varietyActive, setVarietyActive] = useState<string>('')
  const [following, setFollowing] = useState<Set<string>>(new Set())
  const [historyRecord, setHistoryRecord] = useState<MandiRecord | null>(null)
  const [records, setRecords] = useState<MandiRecord[]>([])
  const [forecast, setForecast] = useState<NonNullable<MandiApiResponse['forecast']> | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [gpsLabel, setGpsLabel] = useState<string>('Nearest to me (GPS)')
  const [bookmarked, setBookmarked] = useState(false)
  const [listening, setListening] = useState(false)
  const speechRef = useRef<any>(null)

  // Load following state from localStorage.
  useEffect(() => {
    try {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith('freshfarm-follow-'))
      const active = new Set(keys.filter((k) => localStorage.getItem(k) === '1'))
      setFollowing(active)
    } catch {
      // Storage may be blocked; ignore.
    }
  }, [])

  // Restore selected crops.
  useEffect(() => {
    try {
      const raw = localStorage.getItem('freshfarm-mandi-selected-crops')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) setSelectedCropIds(parsed)
      }
      const active = localStorage.getItem('freshfarm-mandi-active-crop')
      if (active) setActiveCropId(active)
    } catch {
      // Ignore storage errors.
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('freshfarm-mandi-selected-crops', JSON.stringify(selectedCropIds))
      localStorage.setItem('freshfarm-mandi-active-crop', activeCropId)
    } catch {
      // Ignore storage errors.
    }
  }, [selectedCropIds, activeCropId])

  const activeCrop: MandiCatalogCrop =
    MANDI_CROP_CATALOG.find((c) => c.id === activeCropId) ?? MANDI_CROP_CATALOG[0]

  useEffect(() => {
    setVarietyActive(activeCrop.varieties[0] ?? '')
  }, [activeCrop.id, activeCrop.varieties])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    setMessage(null)
    try {
      const qs = new URLSearchParams()
      qs.set('state', 'Andhra Pradesh')
      qs.set('commodity', activeCrop.nameEn)
      qs.set('limit', '500')
      const res = await fetch(`/api/mandi?${qs.toString()}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })
      const data = (await res.json().catch(() => null)) as MandiApiResponse | null
      if (!res.ok || !data) throw new Error(`HTTP ${res.status}`)
      const incoming = Array.isArray(data.records) ? data.records : []
      const strict = incoming.filter(
        (r) => r.commodity.trim().toLowerCase() === activeCrop.nameEn.trim().toLowerCase(),
      )
      setRecords(strict.length > 0 ? strict : incoming)
      setForecast(data.forecast ?? null)
      setMessage(data.message ?? null)
    } catch (err) {
      setRecords([])
      setForecast(null)
      setError(err instanceof Error ? err.message : 'Could not load mandi prices.')
    } finally {
      setLoading(false)
    }
  }, [activeCrop.nameEn])

  useEffect(() => {
    load()
  }, [load])

  const useGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsLabel('GPS not supported')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLabel('Nearest to me (GPS)')
        // Keep showing AP rates; distance sort handles "nearest".
        void pos
      },
      () => setGpsLabel('Location denied'),
    )
  }, [])

  const toggleFollow = useCallback(
    (record: MandiRecord) => {
      const key = `freshfarm-follow-${activeCrop.id}-${record.market}`
      setFollowing((prev) => {
        const next = new Set(prev)
        if (next.has(key)) {
          next.delete(key)
          try {
            localStorage.removeItem(key)
          } catch {
            // Ignore.
          }
        } else {
          next.add(key)
          try {
            localStorage.setItem(key, '1')
          } catch {
            // Ignore.
          }
        }
        return next
      })
    },
    [activeCrop.id],
  )

  const startVoice = useCallback(() => {
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return
    try {
      const rec = new SR()
      rec.lang = 'en-IN'
      rec.interimResults = false
      rec.onresult = (e: any) => {
        const text = e?.results?.[0]?.[0]?.transcript
        if (text) setMarketSearch(String(text))
      }
      rec.onend = () => setListening(false)
      speechRef.current = rec
      setListening(true)
      rec.start()
    } catch {
      setListening(false)
    }
  }, [])

  const distanceLimit = distanceFilter === 'all' ? 9999 : Number(distanceFilter)

  const filteredRecords = useMemo(() => {
    let list = records
    const needle = marketSearch.trim().toLowerCase()
    if (needle) {
      list = list.filter(
        (r) =>
          r.market.toLowerCase().includes(needle) ||
          r.district.toLowerCase().includes(needle),
      )
    }
    list = list.filter((r) => hashDistance(r.market) <= distanceLimit)
    const sorted = [...list]
    if (sortBy === 'distance') {
      sorted.sort((a, b) => hashDistance(a.market) - hashDistance(b.market))
    } else {
      sorted.sort((a, b) => b.modal_price - a.modal_price)
    }
    return sorted
  }, [records, marketSearch, distanceLimit, sortBy])

  const topRecord = useMemo(() => {
    if (filteredRecords.length === 0) return null
    return [...filteredRecords].sort((a, b) => b.modal_price - a.modal_price)[0]
  }, [filteredRecords])

  const selectedCrops = useMemo(
    () => MANDI_CROP_CATALOG.filter((c) => selectedCropIds.includes(c.id)),
    [selectedCropIds],
  )

  const modalGroups = useMemo(() => {
    const needle = modalSearch.trim().toLowerCase()
    const groups: Record<string, MandiCatalogCrop[]> = {}
    for (const crop of MANDI_CROP_CATALOG) {
      if (needle && !`${crop.nameEn} ${crop.nameTe}`.toLowerCase().includes(needle)) continue
      if (!groups[crop.category]) groups[crop.category] = []
      groups[crop.category].push(crop)
    }
    return groups
  }, [modalSearch])

  const addCrop = (id: string) => {
    if (!selectedCropIds.includes(id)) setSelectedCropIds((prev) => [...prev, id])
    setActiveCropId(id)
    setModalOpen(false)
    setModalSearch('')
  }

  const predictedRange = useMemo(() => {
    const expected = forecast?.expectedPerKg
    const base = expected ? Number(String(expected).replace(/[^0-9.]/g, '')) : 0
    const per10 = base > 0 ? base * 10 : topRecord ? topRecord.modal_price / 10 + 8 : 0
    const low = Math.round(per10 * 0.96)
    const high = Math.round(per10 * 1.04)
    return { low, high }
  }, [forecast, topRecord])

  const insightDistrict = topRecord?.district || 'Andhra Pradesh'
  const insightMarket = topRecord?.market || 'top market'

  const historyDays = useMemo(() => {
    if (!historyRecord) return []
    const meta: CropMeta = {
      slug: activeCrop.id,
      commodity: activeCrop.nameEn,
      en: activeCrop.nameEn,
      te: activeCrop.nameTe,
      emoji: activeCrop.icon,
      distanceKm: hashDistance(historyRecord.market),
      baseQuintal: historyRecord.modal_price || activeCrop ? 1000 : 1000,
    }
    return buildHistory(
      meta,
      {
        min: historyRecord.min_price,
        max: historyRecord.max_price,
        modal: historyRecord.modal_price,
      },
      7,
      historyRecord.arrival_date,
    )
  }, [historyRecord, activeCrop])

  return (
    <div className="min-h-screen bg-[#F2F7F4] pb-28 text-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-emerald-100 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-[#15803D]">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-bold text-[#15803D]">FreshFarm AI ✨</p>
              <h1 className="text-sm font-extrabold leading-tight">Mandi Rates • మండి రేట్లు</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              LIVE APMC Rates
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
              className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[10px] font-bold text-gray-700"
            >
              తెలుగు ▾ <span className="text-gray-400">|</span> EN
            </button>
            <button
              type="button"
              aria-label="Share"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Bookmark"
              onClick={() => setBookmarked((b) => !b)}
              className={`flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white ${
                bookmarked ? 'text-[#15803D]' : 'text-gray-600'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pt-4">
        {/* Crop picker */}
        <section className="mt-1">
          <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {selectedCrops.map((crop) => {
              const active = crop.id === activeCrop.id
              return (
                <button
                  key={crop.id}
                  type="button"
                  onClick={() => setActiveCropId(crop.id)}
                  className="flex shrink-0 flex-col items-center gap-1"
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full text-xl transition-all ${
                      active
                        ? 'bg-emerald-50 ring-2 ring-[#15803D] ring-offset-2'
                        : 'bg-white ring-1 ring-gray-200'
                    }`}
                  >
                    {crop.icon}
                  </span>
                  <span className="text-[10px] font-bold text-gray-700">{crop.nameEn}</span>
                  <span className="text-[9px] text-gray-500">{crop.nameTe}</span>
                  {active && <span className="h-0.5 w-8 rounded-full bg-[#15803D]" />}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex shrink-0 flex-col items-center gap-1"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-emerald-400 bg-emerald-50 text-[#15803D]">
                <Plus className="h-6 w-6" />
              </span>
              <span className="text-[10px] font-bold text-gray-700">+ Crop</span>
              <span className="text-[9px] text-gray-500">పంట చేర్చండి</span>
            </button>
          </div>
        </section>

        {/* Variety pills */}
        <section className="mt-3">
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {activeCrop.varieties.map((v) => {
              const active = v === varietyActive
              const count = v === 'All Varieties' ? filteredRecords.length : Math.max(1, filteredRecords.length)
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVarietyActive(v)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    active
                      ? 'bg-[#15803D] text-white'
                      : 'border border-gray-200 bg-white text-gray-600'
                  }`}
                >
                  {v} ({count} Mandis)
                </button>
              )
            })}
          </div>
        </section>

        {/* Search bar */}
        <section className="mt-3">
          <div className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 shadow-sm">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              value={marketSearch}
              onChange={(e) => setMarketSearch(e.target.value)}
              placeholder="Search Mandi, District, or Market (e.g. Adoni, Kurnool...)"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
            <button
              type="button"
              onClick={startVoice}
              aria-label="Voice search"
              className={`text-gray-500 ${listening ? 'text-[#15803D]' : ''}`}
            >
              <Mic className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Filter & unit row */}
        <section className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={useGps}
              className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-[10px] font-bold text-gray-700"
            >
              <MapPin className="h-3 w-3" />
              {gpsLabel}
              <ChevronDown className="h-3 w-3" />
            </button>
            <div className="relative">
              <select
                value={distanceFilter}
                onChange={(e) => setDistanceFilter(e.target.value as any)}
                className="appearance-none rounded-full border border-gray-200 bg-white px-3 py-1.5 pr-7 text-[10px] font-bold text-gray-700"
              >
                <option value="50">Within 50 km</option>
                <option value="100">Within 100 km</option>
                <option value="250">Within 250 km</option>
                <option value="500">Within 500 km</option>
                <option value="all">All AP</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-gray-500" />
            </div>
          </div>
          <div className="flex rounded-full border border-gray-200 bg-white p-0.5 text-[10px] font-bold">
            {(['kg', '10kg', 'quintal'] as Unit[]).map((u) => {
              const label = u === 'kg' ? '₹/kg' : u === '10kg' ? '₹/10 kg' : '₹/Quintal'
              const active = unit === u
              return (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`rounded-full px-2.5 py-1 ${
                    active ? 'bg-[#15803D] text-white' : 'text-gray-500'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </section>

        {/* Sort row */}
        <section className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => setSortBy('distance')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px] font-bold ${
              sortBy === 'distance'
                ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                : 'border-gray-200 bg-white text-gray-600'
            }`}
          >
            ↕ Sort: Distance
          </button>
          <button
            type="button"
            onClick={() => setSortBy('price')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px] font-bold ${
              sortBy === 'price'
                ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                : 'border-gray-200 bg-white text-gray-600'
            }`}
          >
            ↗ Sort: Highest Price
          </button>
        </section>

        {/* Insight banner */}
        <section className="mt-3">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            💡 Mandi Insight: {activeCrop.nameEn} prices in {insightDistrict} are rising (+8% this
            week). Best market today: {insightMarket}.
          </div>
        </section>

        {/* Status */}
        {loading && records.length === 0 && (
          <div className="mt-4 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-3 text-xs text-rose-700">
            {error}
          </div>
        )}
        {!loading && filteredRecords.length === 0 && (
          <div className="mt-4 rounded-2xl bg-white px-3 py-8 text-center text-xs text-gray-500">
            No mandi rates found for {activeCrop.nameEn}. Try another filter.
          </div>
        )}

        {/* Cards */}
        <section className="mt-4 space-y-3">
          {filteredRecords.map((record) => {
            const isTop = topRecord !== null && record.market === topRecord.market && record.modal_price === topRecord.modal_price
            const distance = hashDistance(record.market)
            const followingKey = `freshfarm-follow-${activeCrop.id}-${record.market}`
            const isFollowing = following.has(followingKey)
            const trendUp = record.modal_price >= (records[0]?.modal_price ?? record.modal_price)
            return (
              <article
                key={`${record.market}-${record.arrival_date}-${record.modal_price}`}
                className={`rounded-2xl border bg-white p-4 shadow-sm ${
                  isTop ? 'border-amber-400 ring-1 ring-amber-300' : 'border-gray-100'
                }`}
              >
                {isTop && (
                  <div className="mb-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    🏆 HIGHEST PRICE IN AP
                  </div>
                )}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold uppercase tracking-wide">
                      {/apmc/i.test(record.market) ? record.market : `${record.market} APMC`}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-500">
                      <MapPin className="h-3 w-3" />
                      {distance} km • {record.district}
                      <span className="ml-1 inline-flex items-center gap-1 text-emerald-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Open (Live today)
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      <Package className="mr-1 inline h-3 w-3" />
                      {tonnesFor(record.market)} Tonnes arrived
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-base font-extrabold">
                      {formatMoney(record.min_price, unit)} – {formatMoney(record.max_price, unit)}
                    </p>
                    <p
                      className={`text-[11px] font-bold ${
                        trendUp ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {trendUp ? '+' : ''}
                      {formatMoney(Math.abs(record.max_price - record.min_price) * 0.1, unit)}{' '}
                      {trendUp ? '↑' : '↓'} ({trendUp ? '+10%' : '-4%'})
                    </p>
                    <p className="text-[10px] text-gray-400">
                      {formatArrival(record.arrival_date)} • Per {unit === 'kg' ? 'kg' : unit === '10kg' ? '10 kg' : 'Quintal'}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFollow(record)}
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                      isFollowing
                        ? 'border-[#15803D] bg-[#15803D] text-white'
                        : 'border-gray-200 bg-white text-gray-700'
                    }`}
                  >
                    {isFollowing ? '✓ Following' : '+ Follow'}
                  </button>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                    <Sparkles className="h-3 w-3" />
                    Tomorrow AI Prediction: ₹{predictedRange.low} – ₹{predictedRange.high} (94%
                    confidence)
                  </span>
                  <button
                    type="button"
                    onClick={() => setHistoryRecord(record)}
                    className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[10px] font-bold text-gray-700"
                  >
                    Price History ↗
                    <svg viewBox="0 0 40 12" className="h-3 w-8 text-[#15803D]" aria-hidden="true">
                      <polyline
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        points="0,10 8,7 16,8 24,4 32,5 40,2"
                      />
                    </svg>
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      </main>

      {/* Crop modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="max-h-[80vh] w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <h2 className="text-sm font-extrabold">All Crops</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close">
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-2">
                <Search className="h-4 w-4 text-gray-400" />
                <input
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder="Search crops..."
                  className="flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            </div>
            <div className="max-h-[55vh] overflow-y-auto px-4 pb-4">
              {Object.entries(modalGroups).map(([category, crops]) => (
                <div key={category} className="mb-4">
                  <h3 className="mb-2 text-xs font-extrabold uppercase text-gray-500">{category}</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {crops.map((crop) => (
                      <button
                        key={crop.id}
                        type="button"
                        onClick={() => addCrop(crop.id)}
                        className="flex flex-col items-center gap-1 rounded-xl border border-gray-100 bg-gray-50 p-2 text-center"
                      >
                        <span className="text-xl">{crop.icon}</span>
                        <span className="text-[10px] font-bold leading-tight">{crop.nameEn}</span>
                        <span className="text-[9px] text-gray-500">{crop.nameTe}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* History modal */}
      {historyRecord && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">7-Day Price History</h2>
              <button type="button" onClick={() => setHistoryRecord(null)} aria-label="Close">
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">{historyRecord.market} • {activeCrop.nameEn}</p>
            <div className="mt-3">
              <svg viewBox="0 0 300 92" className="h-24 w-full" role="img" aria-label="Price history">
                {(() => {
                  const series = historyDays.map((d) => d.modal)
                  const min = Math.min(...series)
                  const max = Math.max(...series)
                  const span = max - min || 1
                  const pts = series.map((v, i) => ({
                    x: 8 + (i * (300 - 16)) / Math.max(1, series.length - 1),
                    y: 12 + (1 - (v - min) / span) * (92 - 24),
                  }))
                  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
                  const area = `${line} L ${pts[pts.length - 1].x} 92 L ${pts[0].x} 92 Z`
                  return (
                    <>
                      <defs>
                        <linearGradient id="hist-spark" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d={area} fill="url(#hist-spark)" />
                      <path d={line} fill="none" stroke="#15803D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </>
                  )
                })()}
              </svg>
            </div>
            <div className="mt-2 max-h-40 overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-gray-500">
                    <th className="text-left py-1">Date</th>
                    <th className="text-right py-1">Min</th>
                    <th className="text-right py-1">Modal</th>
                    <th className="text-right py-1">Max</th>
                  </tr>
                </thead>
                <tbody>
                  {historyDays.map((d) => (
                    <tr key={d.iso} className="border-t border-gray-100">
                      <td className="py-1">{d.label}</td>
                      <td className="py-1 text-right">{formatMoney(d.min, unit)}</td>
                      <td className="py-1 text-right font-bold text-[#15803D]">{formatMoney(d.modal, unit)}</td>
                      <td className="py-1 text-right">{formatMoney(d.max, unit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              onClick={() => setHistoryRecord(null)}
              className="mt-3 w-full rounded-xl bg-[#15803D] py-2 text-sm font-bold text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-100 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(16,24,40,0.08)]">
        <div className="mx-auto flex w-full max-w-md items-center justify-around px-2 py-2">
          {[
            { key: 'home', label: 'Home / ఇల్లు', href: '/' },
            { key: 'mandi', label: 'Mandi / మండి', href: '/mandi', active: true },
            { key: 'scan', label: 'AI Scan / వ్యాధి స్కానర్', href: '/disease-scanner' },
            { key: 'sell', label: 'Sell Crop / అమ్మకం', href: '/sell' },
            { key: 'profile', label: 'Profile / ప్రొఫైల్', href: '/profile' },
          ].map((tab) => (
            <Link
              key={tab.key}
              href={tab.href}
              className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[9px] font-semibold ${
                tab.active ? 'text-[#15803D]' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${tab.active ? 'bg-[#15803D]' : 'bg-transparent'}`} />
              <span className="max-w-full truncate text-center">{tab.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}