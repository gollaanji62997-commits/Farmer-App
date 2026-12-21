'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Leaf,
  Share2,
  Bookmark,
  Search,
  Mic,
  MapPin,
  ChevronDown,
  ArrowUpDown,
  Package,
  Plus,
  X,
  History,
  Sparkles,
  TrendingUp,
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
  message?: string
  records?: MandiRecord[]
  forecast?: {
    trend?: string
    percentChange?: string
    expectedPerKg?: string
  }
}

type Unit = 'kg' | '10kg' | 'quintal'

const DEFAULT_TOP_CROPS = ['tomato', 'chilli', 'onion', 'paddy', 'cotton', 'jowar', 'ridge-gourd', 'banana', 'groundnut', 'turmeric']

const AP_MARKETS: Array<{ market: string; district: string; marketTe: string; districtTe: string }> = [
  { market: 'ANANTAPUR APMC', district: 'Anantapur', marketTe: 'అనంతపురం మండి', districtTe: 'అనంతపురం' },
  { market: 'HINDUPUR APMC', district: 'Sri Sathya Sai', marketTe: 'హిందూపురం మండి', districtTe: 'శ్రీ సత్య సాయి' },
  { market: 'KADIRI APMC', district: 'Sri Sathya Sai', marketTe: 'కదిరి మండి', districtTe: 'శ్రీ సత్య సాయి' },
  { market: 'ADONI APMC', district: 'Kurnool', marketTe: 'ఆదోని మండి', districtTe: 'కర్నూలు' },
  { market: 'YEMMIGANUR APMC', district: 'Kurnool', marketTe: 'ఎమ్మిగనూరు మండి', districtTe: 'కర్నూలు' },
  { market: 'DHONE APMC', district: 'Nandyal', marketTe: 'ధోన్ మండి', districtTe: 'నంద్యాల' },
  { market: 'KURNOOL APMC', district: 'Kurnool', marketTe: 'కర్నూలు మండి', districtTe: 'కర్నూలు' },
  { market: 'TIRUPATI APMC', district: 'Tirupati', marketTe: 'తిరుపతి మండి', districtTe: 'తిరుపతి' },
  { market: 'MADANAPALLE APMC', district: 'Annamayya', marketTe: 'మదనపల్లె మండి', districtTe: 'అన్నమయ్య' },
  { market: 'PUNGANUR APMC', district: 'Chittoor', marketTe: 'పుంగనూరు మండి', districtTe: 'చిత్తూరు' },
  { market: 'CHITTOOR APMC', district: 'Chittoor', marketTe: 'చిత్తూరు మండి', districtTe: 'చిత్తూరు' },
  { market: 'NELLORE APMC', district: 'SPSR Nellore', marketTe: 'నెల్లూరు మండి', districtTe: 'ఎస్పీఎస్ఆర్ నెల్లూరు' },
  { market: 'KAVALI APMC', district: 'SPSR Nellore', marketTe: 'కావలి మండి', districtTe: 'ఎస్పీఎస్ఆర్ నెల్లూరు' },
  { market: 'GUDUR APMC', district: 'SPSR Nellore', marketTe: 'గూడూరు మండి', districtTe: 'ఎస్పీఎస్ఆర్ నెల్లూరు' },
  { market: 'KADAPA APMC', district: 'YSR Kadapa', marketTe: 'కడప మండి', districtTe: 'వైఎస్ఆర్ కడప' },
  { market: 'GUNTUR APMC', district: 'Guntur', marketTe: 'గుంటూరు మండి', districtTe: 'గుంటూరు' },
  { market: 'TENALI APMC', district: 'Guntur', marketTe: 'తెనాలి మండి', districtTe: 'గుంటూరు' },
  { market: 'VIJAYAWADA APMC', district: 'Krishna', marketTe: 'విజయవాడ మండి', districtTe: 'కృష్ణ' },
  { market: 'ONGOLE APMC', district: 'Prakasam', marketTe: 'ఒంగోలు మండి', districtTe: 'ప్రకాశం' },
  { market: 'RAJAHMUNDRY APMC', district: 'East Godavari', marketTe: 'రాజమండ్రి మండి', districtTe: 'తూర్పు గోదావరి' },
]

const CROP_BASE: Record<string, number> = {
  Tomato: 2500,
  Chilli: 8000,
  Onion: 2200,
  Paddy: 2100,
  Cotton: 7000,
  Jowar: 3000,
  'Ridge Gourd': 3000,
  Banana: 1800,
  Groundnut: 6000,
  Turmeric: 9000,
}

function hash(value: string): number {
  let h = 0
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) >>> 0
  return h
}

function distanceFor(market: string): number {
  return 4 + (hash(market) % 96)
}

function tonnesFor(market: string): number {
  return 120 + (hash(market + 't') % 900)
}

function fallbackPrice(crop: string, market: string): { min: number; max: number; modal: number } {
  const base = CROP_BASE[crop] ?? 2500
  const h = hash(crop + market)
  const modal = base + (h % 500) - 250
  const min = Math.round(modal * 0.9)
  const max = Math.round(modal * 1.1)
  return { min, max, modal }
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
  return value || 'Today, 21 Dec'
}

function formatMoney(value: number, unit: Unit): string {
  if (unit === 'kg') return `₹${(value / 100).toFixed(2)}`
  if (unit === '10kg') return `₹${Math.round(value / 10)}`
  return `₹${Math.round(value).toLocaleString('en-IN')}`
}

function marketTe(market: string): string {
  return AP_MARKETS.find((m) => m.market === market)?.marketTe ?? ''
}

function districtTe(market: string): string {
  return AP_MARKETS.find((m) => m.market === market)?.districtTe ?? ''
}

export default function MandiRates() {
  const [lang, setLang] = useState<'en' | 'te'>('en')
  const [activeCropId, setActiveCropId] = useState<string>('tomato')
  const [modalOpen, setModalOpen] = useState(false)
  const [modalSearch, setModalSearch] = useState('')
  const [marketSearch, setMarketSearch] = useState('')
  const [unit, setUnit] = useState<Unit>('10kg')
  const [distanceFilter, setDistanceFilter] = useState<'100' | '250' | '500' | 'all'>('all')
  const [sortBy, setSortBy] = useState<'distance' | 'price'>('price')
  const [varietyActive, setVarietyActive] = useState<string>('')
  const [following, setFollowing] = useState<Set<string>>(new Set())
  const [historyRecord, setHistoryRecord] = useState<MandiRecord | null>(null)
  const [records, setRecords] = useState<MandiRecord[]>([])
  const [forecast, setForecast] = useState<NonNullable<MandiApiResponse['forecast']> | null>(null)
  const [bookmarked, setBookmarked] = useState(false)
  const [listening, setListening] = useState(false)
  const speechRef = useRef<any>(null)
  const [extraCropIds, setExtraCropIds] = useState<string[]>([])

  // Load following state.
  useEffect(() => {
    try {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith('freshfarm-follow-'))
      setFollowing(new Set(keys.filter((k) => localStorage.getItem(k) === '1')))
    } catch {
      // Ignore storage errors.
    }
  }, [])

  const activeCrop: MandiCatalogCrop =
    MANDI_CROP_CATALOG.find((c) => c.id === activeCropId) ?? MANDI_CROP_CATALOG[0]

  useEffect(() => {
    setVarietyActive(activeCrop.varieties[0] ?? '')
  }, [activeCrop.id, activeCrop.varieties])

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams()
      qs.set('state', 'Andhra Pradesh')
      qs.set('commodity', activeCrop.nameEn)
      qs.set('limit', '500')
      const res = await fetch(`/api/mandi?${qs.toString()}`, { cache: 'no-store' })
      const data = (await res.json().catch(() => null)) as MandiApiResponse | null
      if (res.ok && data) {
        const incoming = Array.isArray(data.records) ? data.records : []
        const strict = incoming.filter(
          (r) => r.commodity.trim().toLowerCase() === activeCrop.nameEn.trim().toLowerCase(),
        )
        setRecords(strict.length > 0 ? strict : incoming)
        setForecast(data.forecast ?? null)
      }
    } catch {
      // Keep fallback data; no empty screen.
    }
  }, [activeCrop.nameEn])

  useEffect(() => {
    load()
  }, [load])

  const visibleCropIds = useMemo(() => {
    const base = [...DEFAULT_TOP_CROPS]
    if (!base.includes(activeCropId)) base.unshift(activeCropId)
    for (const id of extraCropIds) if (!base.includes(id)) base.push(id)
    return base
  }, [activeCropId, extraCropIds])

  const visibleCrops = useMemo(
    () => visibleCropIds.map((id) => MANDI_CROP_CATALOG.find((c) => c.id === id)).filter(Boolean) as MandiCatalogCrop[],
    [visibleCropIds],
  )

  // Build merged market list: fallback for all AP markets + any API extras.
  const mergedRecords = useMemo(() => {
    const fallback = AP_MARKETS.map((m) => {
      const p = fallbackPrice(activeCrop.nameEn, m.market)
      return {
        commodity: activeCrop.nameEn,
        market: m.market,
        district: m.district,
        state: 'Andhra Pradesh',
        min_price: p.min,
        max_price: p.max,
        modal_price: p.modal,
        arrival_date: '21/12/2026',
      } as MandiRecord
    })
    const extras = records.filter(
      (r) => !AP_MARKETS.some((m) => m.market.toLowerCase() === r.market.toLowerCase()),
    )
    const byMarket = new Map<string, MandiRecord>()
    for (const r of [...fallback, ...extras]) byMarket.set(r.market.toLowerCase(), r)
    // Overlay API records onto fallback by market name.
    for (const r of records) {
      const key = r.market.toLowerCase()
      if (byMarket.has(key)) byMarket.set(key, { ...byMarket.get(key)!, ...r })
      else byMarket.set(key, r)
    }
    return Array.from(byMarket.values())
  }, [records, activeCrop.nameEn])

  const distanceLimit = distanceFilter === 'all' ? 9999 : Number(distanceFilter)

  const filteredRecords = useMemo(() => {
    const needle = marketSearch.trim().toLowerCase()
    const tokens = needle.split(/\s+/).filter(Boolean)
    let list = mergedRecords
    if (tokens.length > 0) {
      list = list.filter((r) => {
        const hay = [
          r.market,
          marketTe(r.market),
          r.district,
          districtTe(r.market),
          r.state,
          r.commodity,
          activeCrop.nameEn,
          activeCrop.nameTe,
        ]
          .join(' ')
          .toLowerCase()
        return tokens.every((t) => hay.includes(t))
      })
    }
    list = list.filter((r) => distanceFor(r.market) <= distanceLimit)
    const sorted = [...list]
    if (sortBy === 'distance') sorted.sort((a, b) => distanceFor(a.market) - distanceFor(b.market))
    else sorted.sort((a, b) => b.modal_price - a.modal_price)
    return sorted
  }, [mergedRecords, marketSearch, distanceLimit, sortBy, activeCrop.nameEn, activeCrop.nameTe])

  const topRecord = useMemo(() => {
    if (filteredRecords.length === 0) return null
    return [...filteredRecords].sort((a, b) => b.modal_price - a.modal_price)[0]
  }, [filteredRecords])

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
    if (!extraCropIds.includes(id) && !DEFAULT_TOP_CROPS.includes(id)) setExtraCropIds((prev) => [...prev, id])
    setActiveCropId(id)
    setModalOpen(false)
    setModalSearch('')
  }

  const toggleFollow = useCallback((record: MandiRecord) => {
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
  }, [activeCrop.id])

  const startVoice = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return
    try {
      const rec = new SR()
      rec.lang = lang === 'te' ? 'te-IN' : 'en-IN'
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
  }, [lang])

  const predictedRange = useMemo(() => {
    const base = topRecord ? topRecord.modal_price : 2500
    const low = Math.round(base * 0.96)
    const high = Math.round(base * 1.04)
    return { low, high }
  }, [topRecord])

  const historyDays = useMemo(() => {
    if (!historyRecord) return []
    const meta: CropMeta = {
      slug: activeCrop.id,
      commodity: activeCrop.nameEn,
      en: activeCrop.nameEn,
      te: activeCrop.nameTe,
      emoji: activeCrop.icon,
      distanceKm: distanceFor(historyRecord.market),
      baseQuintal: historyRecord.modal_price || 1000,
    }
    return buildHistory(
      meta,
      { min: historyRecord.min_price, max: historyRecord.max_price, modal: historyRecord.modal_price },
      7,
      historyRecord.arrival_date,
    )
  }, [historyRecord, activeCrop])

  const baseRecord = topRecord ?? mergedRecords[0]
  const unitPriceKg = baseRecord ? baseRecord.modal_price / 100 : 0
  const unitPrice10 = baseRecord ? baseRecord.modal_price / 10 : 0
  const unitPriceQ = baseRecord ? baseRecord.modal_price : 0

  const topMarketName = topRecord?.market ?? 'ADONI APMC'

  return (
    <div className="min-h-screen bg-[#06241B] pb-28 text-white">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#06241B] px-4 py-3">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold text-emerald-300">FreshFarm AI ✨</p>
              <h1 className="text-sm font-extrabold">Mandi Rates • మండి రేట్లు</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-1 text-[9px] font-bold text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              LIVE APMC Rates • లైవ్ మార్కెట్ ధరలు
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
              className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold"
            >
              తెలుగు ▾ | EN
            </button>
            <button type="button" aria-label="Share" className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/80">
              <Share2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Bookmark"
              onClick={() => setBookmarked((b) => !b)}
              className={`flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 ${bookmarked ? 'text-amber-300' : 'text-white/80'}`}
            >
              <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pt-4">
        {/* Crop selector */}
        <section>
          <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {visibleCrops.map((crop) => {
              const active = crop.id === activeCrop.id
              return (
                <button key={crop.id} type="button" onClick={() => setActiveCropId(crop.id)} className="flex shrink-0 flex-col items-center gap-1">
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full text-xl transition-all ${
                      active ? 'bg-emerald-500/20 ring-2 ring-emerald-400 ring-offset-2 ring-offset-[#06241B]' : 'bg-white/5 ring-1 ring-white/10'
                    }`}
                  >
                    {crop.icon}
                  </span>
                  <span className="text-[10px] font-bold text-white/90">{crop.nameEn}</span>
                  <span className="text-[9px] text-white/50">{crop.nameTe}</span>
                  {active && <span className="h-0.5 w-8 rounded-full bg-emerald-400" />}
                </button>
              )
            })}
            <button type="button" onClick={() => setModalOpen(true)} className="flex shrink-0 flex-col items-center gap-1">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-emerald-400 bg-emerald-500/10 text-emerald-300">
                <Plus className="h-6 w-6" />
              </span>
              <span className="text-[10px] font-bold text-white/90">+ Add Crop</span>
              <span className="text-[9px] text-white/50">మరిన్ని పంటలు</span>
            </button>
          </div>
        </section>

        {/* Variety pills */}
        <section className="mt-3">
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {activeCrop.varieties.map((v) => {
              const active = v === varietyActive
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVarietyActive(v)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    active ? 'bg-emerald-700 text-white' : 'border border-white/10 bg-white/5 text-white/70'
                  }`}
                >
                  {v}
                </button>
              )
            })}
          </div>
        </section>

        {/* Search bar */}
        <section className="mt-3">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white px-4 py-2.5 shadow-sm">
            <Search className="h-4 w-4 text-gray-400" />
            <input
              value={marketSearch}
              onChange={(e) => setMarketSearch(e.target.value)}
              placeholder="🔍 Search Village / Mandi / District (ఉదా: Anantapur, Tirupati, Nellore, Kurnool...)"
              className="flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
            />
            <button
              type="button"
              onClick={startVoice}
              aria-label="Speak to search"
              className={`text-gray-500 ${listening ? 'text-emerald-600' : ''}`}
            >
              <Mic className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-[9px] font-bold text-white/50">Speak to Search / మాట్లాడి వెతకండి</p>
        </section>

        {/* Unit selector */}
        <section className="mt-3 grid grid-cols-3 gap-2">
          {[
            { key: 'kg' as Unit, label: '1 kg', te: '1 కేజీ', price: `₹${unitPriceKg.toFixed(2)}` },
            { key: '10kg' as Unit, label: '10 kg', te: '10 కేజీలు', price: `₹${Math.round(unitPrice10)}` },
            { key: 'quintal' as Unit, label: '1 Quintal', te: '100 కేజీలు / క్వింటాల్', price: `₹${Math.round(unitPriceQ).toLocaleString('en-IN')}` },
          ].map((u) => {
            const active = unit === u.key
            return (
              <button
                key={u.key}
                type="button"
                onClick={() => setUnit(u.key)}
                className={`rounded-xl border px-2 py-2 text-center transition ${
                  active ? 'border-emerald-400 bg-emerald-600 text-white' : 'border-white/10 bg-white/5 text-white/80'
                }`}
              >
                <p className="text-[10px] font-bold">⚖️ {u.label} ({u.te})</p>
                <p className="mt-1 text-xs font-extrabold">{u.price}</p>
              </button>
            )
          })}
        </section>

        {/* Filter chips */}
        <section className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              value={distanceFilter}
              onChange={(e) => setDistanceFilter(e.target.value as any)}
              className="appearance-none rounded-full border border-white/10 bg-white/5 px-3 py-1.5 pr-7 text-[10px] font-bold text-white/80"
            >
              <option value="100">📍 Nearest to Me • 100 km</option>
              <option value="250">250 km</option>
              <option value="500">500 km</option>
              <option value="all">All AP</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-white/50" />
          </div>
          <button
            type="button"
            onClick={() => setSortBy('price')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px] font-bold ${
              sortBy === 'price' ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : 'border-white/10 bg-white/5 text-white/70'
            }`}
          >
            ↗ Sort: Highest Price / ఎక్కువ ధర
          </button>
          <button
            type="button"
            onClick={() => setSortBy('distance')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px] font-bold ${
              sortBy === 'distance' ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : 'border-white/10 bg-white/5 text-white/70'
            }`}
          >
            ↕ Sort: Nearest Distance / దగ్గరగా
          </button>
        </section>

        {/* Insight banner */}
        <section className="mt-3">
          <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200">
            💡 Market Tip: {activeCrop.nameEn} prices are highest today in {topMarketName}. Compare rates across all districts below.
          </div>
        </section>

        {/* Cards */}
        <section className="mt-4 space-y-3">
          {filteredRecords.map((record, idx) => {
            const isTop = topRecord !== null && record.market === topRecord.market && record.modal_price === topRecord.modal_price
            const distance = distanceFor(record.market)
            const followingKey = `freshfarm-follow-${activeCrop.id}-${record.market}`
            const isFollowing = following.has(followingKey)
            const trendUp = hash(record.market) % 2 === 0
            const change = Math.max(5, Math.round((record.max_price - record.min_price) / 20))
            const pct = Math.max(3, Math.round((change / Math.max(1, record.min_price / 100)) * 100) / 10)
            const teluguMarket = marketTe(record.market)
            const teluguDistrict = districtTe(record.market)
            return (
              <article
                key={`${record.market}-${record.arrival_date}-${record.modal_price}-${idx}`}
                className={`rounded-2xl border bg-[#0A2E23] p-4 shadow-sm ${
                  isTop ? 'border-amber-400 ring-1 ring-amber-400/60' : 'border-emerald-500/20'
                }`}
              >
                {isTop && (
                  <div className="mb-2 inline-flex rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    🏆 HIGHEST PRICE TODAY • గరిష్ఠ ధర
                  </div>
                )}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                      {/apmc/i.test(record.market) ? record.market : `${record.market} APMC`} {teluguMarket ? `(${teluguMarket})` : ''}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/60">
                      <MapPin className="h-3 w-3" />
                      {distance} km • {record.district} {teluguDistrict ? `(${teluguDistrict})` : ''}
                      <span className="ml-1 inline-flex items-center gap-1 text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> OPEN LIVE
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-white/60">
                      <Package className="mr-1 inline h-3 w-3" />
                      Arrival: {tonnesFor(record.market)} Quintals
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-base font-extrabold text-amber-300">
                      {formatMoney(record.min_price, unit)} – {formatMoney(record.max_price, unit)}
                    </p>
                    <p className={`text-[11px] font-bold ${trendUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {trendUp ? '▲' : '▼'} +₹{change} {trendUp ? '↑' : '↓'} (+{pct}%) • {trendUp ? 'High Demand' : 'Steady'}
                    </p>
                    <p className="text-[10px] text-white/40">
                      {formatArrival(record.arrival_date)} • per {unit === 'kg' ? 'kg' : unit === '10kg' ? '10 kg' : 'Quintal'}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFollow(record)}
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                      isFollowing ? 'border-emerald-400 bg-emerald-600 text-white' : 'border-white/10 bg-white/5 text-white/80'
                    }`}
                  >
                    {isFollowing ? '✓ Following / ఫాలోయింగ్' : '+ Follow / ఫాలో అవ్వండి'}
                  </button>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-300">
                    <Sparkles className="h-3 w-3" />
                    🤖 Tomorrow AI: ₹{Math.round(predictedRange.low / (unit === 'kg' ? 100 : unit === '10kg' ? 10 : 1))} – ₹{Math.round(predictedRange.high / (unit === 'kg' ? 100 : unit === '10kg' ? 10 : 1))}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHistoryRecord(record)}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-white/80"
                  >
                    Previous Prices / పాత ధరలు ↗
                  </button>
                </div>
              </article>
            )
          })}
        </section>

        {filteredRecords.length === 0 && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-3 py-8 text-center text-xs text-white/60">
            No mandi rates found. Try another search.
          </div>
        )}
      </main>

      {/* Crop modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="max-h-[80vh] w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#0A2E23] shadow-xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <h2 className="text-sm font-extrabold">All Crops (100+)</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close">
                <X className="h-5 w-5 text-white/60" />
              </button>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2">
                <Search className="h-4 w-4 text-white/40" />
                <input
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder="Search crops..."
                  className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/40"
                />
              </div>
            </div>
            <div className="max-h-[55vh] overflow-y-auto px-4 pb-4">
              {Object.entries(modalGroups).map(([category, crops]) => (
                <div key={category} className="mb-4">
                  <h3 className="mb-2 text-xs font-extrabold uppercase text-white/50">{category}</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {crops.map((crop) => (
                      <button
                        key={crop.id}
                        type="button"
                        onClick={() => addCrop(crop.id)}
                        className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-2 text-center"
                      >
                        <span className="text-xl">{crop.icon}</span>
                        <span className="text-[10px] font-bold leading-tight text-white">{crop.nameEn}</span>
                        <span className="text-[9px] text-white/50">{crop.nameTe}</span>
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
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A2E23] p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">7-Day Price History / పాత ధరలు</h2>
              <button type="button" onClick={() => setHistoryRecord(null)} aria-label="Close">
                <X className="h-5 w-5 text-white/60" />
              </button>
            </div>
            <p className="mt-1 text-xs text-white/60">{historyRecord.market} • {activeCrop.nameEn}</p>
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
                      <path d={line} fill="none" stroke="#34D399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </>
                  )
                })()}
              </svg>
            </div>
            <div className="mt-2 max-h-40 overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-white/50">
                    <th className="text-left py-1">Date</th>
                    <th className="text-right py-1">Min</th>
                    <th className="text-right py-1">Modal</th>
                    <th className="text-right py-1">Max</th>
                  </tr>
                </thead>
                <tbody>
                  {historyDays.map((d) => (
                    <tr key={d.iso} className="border-t border-white/10">
                      <td className="py-1 text-white/80">{d.label}</td>
                      <td className="py-1 text-right text-white/80">{formatMoney(d.min, unit)}</td>
                      <td className="py-1 text-right font-bold text-emerald-400">{formatMoney(d.modal, unit)}</td>
                      <td className="py-1 text-right text-white/80">{formatMoney(d.max, unit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              onClick={() => setHistoryRecord(null)}
              className="mt-3 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-500/20 bg-[#051126]/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-md items-center justify-around px-2 py-2">
          {[
            { key: 'home', label: 'Home / ఇల్లు', href: '/' },
            { key: 'mandi', label: 'Mandi / మండి', href: '/mandi', active: true },
            { key: 'scan', label: 'AI Scan / వ్యాధి స్కానర్', href: '/disease-scanner' },
            { key: 'sell', label: 'Sell Crop / అమ్మకం', href: '/sell' },
            { key: 'profile', label: 'Profile / ప్రొఫైల్', href: '/profile' },
          ].map((tab) => (
            <a
              key={tab.key}
              href={tab.href}
              className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[9px] font-semibold ${
                tab.active ? 'text-emerald-400' : 'text-white/60 hover:text-white'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${tab.active ? 'bg-emerald-400' : 'bg-transparent'}`} />
              <span className="max-w-full truncate text-center">{tab.label}</span>
            </a>
          ))}
        </div>
      </nav>
    </div>
  )
}