'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Search,
  Volume2,
  RefreshCw,
  ChevronDown,
  X,
} from 'lucide-react'
import { districtsForState } from '../../data/indianDistricts'

type Lang = 'te' | 'en'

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
  isEstimated?: boolean
}

type CropItem = {
  te: string
  en: string
  emoji: string
  commodity: string
  category: 'veg' | 'fruit' | 'grain' | 'spice' | 'other'
}

const CROPS: CropItem[] = [
  // Vegetables
  { te: 'టమోటా', en: 'Tomato', emoji: '🍅', commodity: 'Tomato', category: 'veg' },
  { te: 'ఉల్లి', en: 'Onion', emoji: '🧅', commodity: 'Onion', category: 'veg' },
  { te: 'బంగాళాదుంప', en: 'Potato', emoji: '🥔', commodity: 'Potato', category: 'veg' },
  { te: 'వంకాయ', en: 'Brinjal', emoji: '🍆', commodity: 'Brinjal', category: 'veg' },
  { te: 'క్యాబేజీ', en: 'Cabbage', emoji: '🥬', commodity: 'Cabbage', category: 'veg' },
  { te: 'క్యాలీఫ్లవర్', en: 'Cauliflower', emoji: '🥦', commodity: 'Cauliflower', category: 'veg' },
  { te: 'బెండకాయ', en: 'Lady Finger (Okra)', emoji: '🌿', commodity: 'Bhindi', category: 'veg' },
  { te: 'పచ్చి మిర్చి', en: 'Green Chilli', emoji: '🌶️', commodity: 'Chilli (Green)', category: 'veg' },
  { te: 'క్యారెట్', en: 'Carrot', emoji: '🥕', commodity: 'Carrot', category: 'veg' },
  { te: 'మునగకాయ', en: 'Drumstick', emoji: '🥢', commodity: 'Drumstick', category: 'veg' },
  { te: 'సొరకాయ', en: 'Bottle Gourd', emoji: '🥒', commodity: 'Bottle Gourd', category: 'veg' },
  // Fruits
  { te: 'అరటి', en: 'Banana', emoji: '🍌', commodity: 'Banana', category: 'fruit' },
  { te: 'మామిడి', en: 'Mango', emoji: '🥭', commodity: 'Mango', category: 'fruit' },
  { te: 'బొప్పాయి', en: 'Papaya', emoji: '🍈', commodity: 'Papaya', category: 'fruit' },
  { te: 'దానిమ్మ', en: 'Pomegranate', emoji: '🍎', commodity: 'Pomegranate', category: 'fruit' },
  { te: 'బత్తాయి', en: 'Sweet Lime (Mosambi)', emoji: '🍊', commodity: 'Sweet Lime', category: 'fruit' },
  { te: 'పుచ్చకాయ', en: 'Watermelon', emoji: '🍉', commodity: 'Watermelon', category: 'fruit' },
  { te: 'జామ', en: 'Guava', emoji: '🍐', commodity: 'Guava', category: 'fruit' },
  // Grains
  { te: 'వరి', en: 'Paddy (Sonamasuri)', emoji: '🌾', commodity: 'Paddy', category: 'grain' },
  { te: 'జొన్న', en: 'Jowar (Sorghum)', emoji: '🌾', commodity: 'Jowar', category: 'grain' },
  { te: 'మొక్కజొన్న', en: 'Maize', emoji: '🌽', commodity: 'Maize', category: 'grain' },
  { te: 'గోధుమ', en: 'Wheat', emoji: '🌾', commodity: 'Wheat', category: 'grain' },
  { te: 'సజ్జ', en: 'Bajra', emoji: '🌾', commodity: 'Bajra', category: 'grain' },
  { te: 'రాగి', en: 'Ragi', emoji: '🌾', commodity: 'Ragi', category: 'grain' },
  { te: 'కంది', en: 'Red Gram (Toor)', emoji: '🫘', commodity: 'Red Gram', category: 'grain' },
  // Spices
  { te: 'ఎండు మిర్చి', en: 'Dry Red Chilli (Teja)', emoji: '🌶️', commodity: 'Dry Red Chilli', category: 'spice' },
  { te: 'పసుపు', en: 'Turmeric', emoji: '🟡', commodity: 'Turmeric', category: 'spice' },
  { te: 'ధనియాలు', en: 'Coriander', emoji: '🌿', commodity: 'Coriander', category: 'spice' },
  { te: 'వెల్లుల్లి', en: 'Garlic', emoji: '🧄', commodity: 'Garlic', category: 'spice' },
  { te: 'అల్లం', en: 'Ginger', emoji: '🫚', commodity: 'Ginger', category: 'spice' },
  { te: 'చింతపండు', en: 'Tamarind', emoji: '🟤', commodity: 'Tamarind', category: 'spice' },
  // Others
  { te: 'వేరుశనగ', en: 'Groundnut', emoji: '🥜', commodity: 'Groundnut', category: 'other' },
  { te: 'పత్తి', en: 'Cotton', emoji: '☁️', commodity: 'Cotton', category: 'other' },
  { te: 'పొద్దుతిరుగుడు', en: 'Sunflower', emoji: '🌻', commodity: 'Sunflower', category: 'other' },
  { te: 'నువ్వులు', en: 'Sesame', emoji: '🌾', commodity: 'Sesame', category: 'other' },
]

const AP_DISTRICTS = [
  'Kurnool', 'Anantapur', 'Chittoor', 'Guntur', 'SPSR Nellore', 'Krishna',
  'Visakhapatnam', 'East Godavari', 'West Godavari', 'Kadapa', 'Prakasam',
  'Srikakulam', 'Vizianagaram',
]

const TS_DISTRICTS = [
  'Hyderabad', 'Rangareddy', 'Warangal', 'Karimnagar', 'Nizamabad', 'Khammam',
  'Nalgonda', 'Mahabubnagar', 'Adilabad', 'Medak',
]

const STATES = [
  'Andhra Pradesh', 'Telangana', 'Karnataka', 'Tamil Nadu', 'Maharashtra',
  'Madhya Pradesh', 'Uttar Pradesh', 'Rajasthan', 'Gujarat', 'Punjab',
  'Haryana', 'Bihar', 'West Bengal', 'Odisha', 'Kerala', 'Assam',
]

const MARKETS: { market: string; district: string; state: string }[] = [
  { market: 'Kurnool', district: 'Kurnool', state: 'Andhra Pradesh' },
  { market: 'Nellore', district: 'SPSR Nellore', state: 'Andhra Pradesh' },
  { market: 'Madanapalle', district: 'Chittoor', state: 'Andhra Pradesh' },
  { market: 'Guntur', district: 'Guntur', state: 'Andhra Pradesh' },
  { market: 'Vijayawada', district: 'Krishna', state: 'Andhra Pradesh' },
  { market: 'Anantapur', district: 'Anantapur', state: 'Andhra Pradesh' },
  { market: 'Kadapa', district: 'Kadapa', state: 'Andhra Pradesh' },
  { market: 'Visakhapatnam', district: 'Visakhapatnam', state: 'Andhra Pradesh' },
  { market: 'Hyderabad', district: 'Hyderabad', state: 'Telangana' },
  { market: 'Warangal', district: 'Warangal', state: 'Telangana' },
  { market: 'Karimnagar', district: 'Karimnagar', state: 'Telangana' },
  { market: 'Nizamabad', district: 'Nizamabad', state: 'Telangana' },
  { market: 'Khammam', district: 'Khammam', state: 'Telangana' },
  { market: 'Nalgonda', district: 'Nalgonda', state: 'Telangana' },
]

const MARKET_FACTOR: Record<string, number> = {
  Kurnool: 0.95, Nellore: 1.0, Madanapalle: 1.05, Guntur: 1.02,
  Vijayawada: 1.03, Anantapur: 0.94, Kadapa: 0.97, Visakhapatnam: 1.01,
  Hyderabad: 1.08, Warangal: 0.99, Karimnagar: 0.98, Nizamabad: 1.0,
  Khammam: 0.97, Nalgonda: 0.96,
}

const BASE_PRICE: Record<string, number> = {
  Tomato: 1800, Onion: 2200, Potato: 1600, Brinjal: 2000, Cabbage: 1200,
  Cauliflower: 1800, Bhindi: 2500, 'Chilli (Green)': 3000, Carrot: 2400,
  Drumstick: 4000, 'Bottle Gourd': 1200, Banana: 2000, Mango: 4500,
  Papaya: 1800, Pomegranate: 8000, 'Sweet Lime': 2500, Watermelon: 1200,
  Guava: 3000, Paddy: 2100, Jowar: 2800, Maize: 2000, Wheat: 2200,
  Bajra: 2400, Ragi: 3200, 'Red Gram': 7500, 'Dry Red Chilli': 12000,
  Turmeric: 7000, Coriander: 8000, Garlic: 6000, Ginger: 5000,
  Tamarind: 6000, Groundnut: 5500, Cotton: 6500, Sunflower: 4500,
  Sesame: 9000,
}

function districtsForSelectedState(state: string): string[] {
  if (state === 'Andhra Pradesh') return AP_DISTRICTS
  if (state === 'Telangana') return TS_DISTRICTS
  return districtsForState(state)
}

function getReferenceRecords(crop: CropItem, state: string, district: string): MandiRecord[] {
  let markets = MARKETS.filter((m) => state === 'All' || m.state === state)
  if (district && district !== 'All') {
    const dMatch = markets.filter((m) => m.district.toLowerCase() === district.toLowerCase())
    if (dMatch.length) markets = dMatch
  }
  if (markets.length === 0) {
    const districts = districtsForSelectedState(state)
    markets = districts.slice(0, 8).map((d) => ({ market: d, district: d, state }))
  }
  if (markets.length === 0) {
    markets = MARKETS.slice(0, 5)
  }
  const base = BASE_PRICE[crop.commodity] ?? 2000
  const today = new Date().toLocaleDateString('en-IN')
  return markets.map((m) => {
    const factor = MARKET_FACTOR[m.market] ?? (0.95 + (m.market.charCodeAt(0) % 10) / 100)
    const modal = Math.round(base * factor)
    const min = Math.round(modal * 0.9)
    const max = Math.round(modal * 1.1)
    return {
      state: m.state,
      district: m.district,
      market: m.market,
      commodity: crop.commodity,
      variety: 'Local',
      grade: 'FAQ',
      arrival_date: today,
      min_price: min,
      max_price: max,
      modal_price: modal,
      isEstimated: true,
    }
  })
}

export default function MandiPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [selectedCrop, setSelectedCrop] = useState<CropItem>(CROPS[0])
  const [category, setCategory] = useState<string>('All')
  const [stateFilter, setStateFilter] = useState<string>('Andhra Pradesh')
  const [districtFilter, setDistrictFilter] = useState<string>('All')
  const [marketFilter, setMarketFilter] = useState<string>('All')

  const [records, setRecords] = useState<MandiRecord[]>([])
  const [usedReference, setUsedReference] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [missingKey, setMissingKey] = useState<boolean>(false)

  const [sortHigh, setSortHigh] = useState<boolean>(true)

  // modal selector state
  const [modalType, setModalType] = useState<'state' | 'district' | 'market' | null>(null)
  const [modalQuery, setModalQuery] = useState('')

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  const fetchRates = async () => {
    setLoading(true)
    setError(null)
    setMissingKey(false)
    setUsedReference(false)
    try {
      const params = new URLSearchParams()
      params.set('state', stateFilter)
      if (districtFilter && districtFilter !== 'All') params.set('district', districtFilter)
      if (marketFilter && marketFilter !== 'All') params.set('market', marketFilter)
      params.set('commodity', selectedCrop.commodity)

      const res = await fetch(`/api/mandi?${params.toString()}`, { cache: 'no-store' })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        if (data?.error === 'MISSING_API_KEY') {
          setMissingKey(true)
          setError(data.message || 'Missing API key.')
        } else {
          setError(data?.message || 'Failed to load rates.')
        }
        setRecords([])
        return
      }
      const live = Array.isArray(data?.records) ? data.records : []
      if (live.length > 0) {
        setRecords(live)
        setUsedReference(false)
      } else {
        setRecords(getReferenceRecords(selectedCrop, stateFilter, districtFilter))
        setUsedReference(true)
      }
    } catch {
      setError(t('నెట్‌వర్క్ లోపం.', 'Network error.'))
      setRecords(getReferenceRecords(selectedCrop, stateFilter, districtFilter))
      setUsedReference(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRates()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCrop, stateFilter, districtFilter, marketFilter])

  const districtOptions = ['All', ...districtsForSelectedState(stateFilter)]
  const marketOptions = ['All', ...Array.from(new Set(records.map((r) => r.market).filter(Boolean)))]

  const exactRecord = records.find((r) => {
    const districtOk = districtFilter === 'All' || r.district.toLowerCase() === districtFilter.toLowerCase()
    const marketOk = marketFilter === 'All' || r.market.toLowerCase() === marketFilter.toLowerCase()
    return districtOk && marketOk
  })

  const selectedRate = exactRecord || records[0] || null
  const hasExact = usedReference ? true : (Boolean(exactRecord) || (districtFilter === 'All' && marketFilter === 'All'))

  const sortedRecords = [...records].sort((a, b) =>
    sortHigh ? b.modal_price - a.modal_price : a.modal_price - b.modal_price,
  )

  const speak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !selectedRate) return
    try {
      window.speechSynthesis.cancel()
      const perKg = (selectedRate.modal_price / 100).toFixed(2)
      const text =
        lang === 'te'
          ? `${selectedCrop.te} ధర. కిలోకు ${perKg} రూపాయలు. క్వింటాల్‌కు ${selectedRate.modal_price} రూపాయలు.`
          : `${selectedCrop.en} price. ${perKg} rupees per kg. ${selectedRate.modal_price} rupees per quintal.`
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      window.speechSynthesis.speak(u)
    } catch {
      // ignore
    }
  }

  const openModal = (type: 'state' | 'district' | 'market') => {
    setModalType(type)
    setModalQuery('')
  }

  const closeModal = () => setModalType(null)

  const modalOptions = (): string[] => {
    if (modalType === 'state') return STATES
    if (modalType === 'district') return districtOptions
    if (modalType === 'market') return marketOptions
    return []
  }

  const filteredModalOptions = modalOptions().filter((o) =>
    o.toLowerCase().includes(modalQuery.toLowerCase()),
  )

  const selectOption = (val: string) => {
    if (modalType === 'state') {
      setStateFilter(val)
      setDistrictFilter('All')
      setMarketFilter('All')
    } else if (modalType === 'district') setDistrictFilter(val)
    else if (modalType === 'market') setMarketFilter(val)
    closeModal()
  }

  const categoryPills = [
    { key: 'All', label: t('అన్నీ', 'All') },
    { key: 'veg', label: '🥦 Vegetables / కూరగాయలు' },
    { key: 'fruit', label: '🍎 Fruits / పండ్లు' },
    { key: 'grain', label: '🌾 Grains / ధాన్యాలు' },
    { key: 'spice', label: '🌶️ Spices / మసాలాలు' },
    { key: 'other', label: '🥜 Others / ఇతరులు' },
  ]

  const filteredCrops = category === 'All' ? CROPS : CROPS.filter((c) => c.category === category)

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-gray-900">
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3 max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="text-sm font-extrabold text-gray-900">Live Mandi Rates</p>
            <p className="text-[10px] text-gray-500">లైవ్ మండి ధరలు</p>
          </div>
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
            className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
          >
            {lang === 'te' ? 'EN' : 'TE'}
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Category pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categoryPills.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setCategory(p.key)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${
                category === p.key
                  ? 'border-[#16A34A] bg-emerald-50 text-[#16A34A]'
                  : 'border-gray-200 bg-white text-gray-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Crop strip */}
        <div className="rounded-2xl bg-white p-3 shadow-sm border border-gray-100">
          <p className="text-xs font-bold text-gray-700 mb-2">{t('పంటను ఎంచుకోండి', 'Select Crop')}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {filteredCrops.map((c) => (
              <button
                key={c.commodity}
                type="button"
                onClick={() => setSelectedCrop(c)}
                className={`shrink-0 flex flex-col items-center gap-1 rounded-xl border px-3 py-2 min-w-[72px] ${
                  selectedCrop.commodity === c.commodity
                    ? 'border-[#16A34A] bg-emerald-50'
                    : 'border-gray-200 bg-white'
                }`}
              >
                <span className="text-2xl">{c.emoji}</span>
                <span className="text-[10px] font-bold text-gray-900">{lang === 'te' ? c.te : c.en}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-3 gap-2">
          <FilterPill label={t('రాష్ట్రం', 'State')} value={stateFilter} onClick={() => openModal('state')} />
          <FilterPill label={t('జిల్లా', 'District')} value={districtFilter} onClick={() => openModal('district')} />
          <FilterPill label={t('మార్కెట్', 'Market')} value={marketFilter} onClick={() => openModal('market')} />
        </div>

        {loading && (
          <div className="rounded-2xl bg-white p-8 shadow-sm border border-gray-100 text-center text-gray-500">
            {t('లోడ్ అవుతోంది...', 'Loading live rates...')}
          </div>
        )}

        {missingKey && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 space-y-3">
            <p className="text-sm text-amber-800">
              {t('DATA_GOV_API_KEY లేదు. .env.local లో DATA_GOV_API_KEY జోడించండి.', 'DATA_GOV_API_KEY is not configured. Add it to .env.local.')}
            </p>
            <button
              type="button"
              onClick={fetchRates}
              className="w-full h-11 rounded-full bg-amber-600 text-white font-bold"
            >
              {t('మళ్లీ ప్రయత్నించండి', 'Retry')}
            </button>
          </div>
        )}

        {!missingKey && error && !loading && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 space-y-3">
            <p className="text-sm text-amber-800">{error}</p>
            <button
              type="button"
              onClick={fetchRates}
              className="w-full h-11 rounded-full bg-amber-600 text-white font-bold"
            >
              {t('మళ్లీ ప్రయత్నించండి', 'Retry')}
            </button>
          </div>
        )}

        {!loading && !error && !missingKey && (
          <>
            {usedReference && (
              <div className="flex justify-center">
                <span className="inline-flex items-center rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-bold text-amber-800">
                  Estimated Market Reference (Live APMC offline)
                </span>
              </div>
            )}

            {!hasExact && selectedRate && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
                {t(
                  `ఈరోజు ${marketFilter !== 'All' ? marketFilter : districtFilter} కు నమోదు లేదు. క్రింద ఇతర మార్కెట్ల తాజా ధరలు చూపిస్తున్నాం.`,
                  `No live entry reported for ${marketFilter !== 'All' ? marketFilter : districtFilter} today. Showing latest live rates from nearby/other markets below.`,
                )}
              </div>
            )}

            {selectedRate && (
              <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500">{selectedRate.market}, {selectedRate.district}</p>
                    <p className="text-lg font-extrabold text-gray-900">{selectedCrop.te} / {selectedCrop.en}</p>
                  </div>
                  <span className="text-xs text-gray-500">{selectedRate.arrival_date}</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <PriceCard label={t('కనిష్టం', 'Min')} value={selectedRate.min_price} />
                  <PriceCard label={t('సగటు (Modal)', 'Modal')} value={selectedRate.modal_price} highlight />
                  <PriceCard label={t('గరిష్టం', 'Max')} value={selectedRate.max_price} />
                </div>
                <div className="text-xs text-gray-600 space-y-1">
                  <p>{t('రకం', 'Variety')}: {selectedRate.variety || '-'}</p>
                  <p>{t('గ్రేడ్', 'Grade')}: {selectedRate.grade || '-'}</p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-emerald-50 p-3 text-center">
                    <p className="text-[10px] font-bold text-gray-600">1 kg</p>
                    <p className="text-sm font-extrabold text-[#16A34A]">₹{(selectedRate.modal_price / 100).toFixed(2)}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-3 text-center">
                    <p className="text-[10px] font-bold text-gray-600">10 kg</p>
                    <p className="text-sm font-extrabold text-[#16A34A]">₹{(selectedRate.modal_price / 10).toFixed(2)}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-3 text-center">
                    <p className="text-[10px] font-bold text-gray-600">1 Quintal</p>
                    <p className="text-sm font-extrabold text-[#16A34A]">₹{selectedRate.modal_price}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={speak}
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#16A34A]"
                >
                  <Volume2 className="h-4 w-4" /> 🔊 {t('వినండి', 'Listen')}
                </button>
              </div>
            )}

            {!selectedRate && records.length === 0 && (
              <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                {t('ఈ పంటకు లైవ్ రేట్లు లేవు.', 'No live rates for this crop.')}
              </div>
            )}

            {records.length > 0 && (
              <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-gray-900">{t('మార్కెట్ల పోలిక', 'Market Comparison')}</p>
                  <button
                    type="button"
                    onClick={() => setSortHigh((s) => !s)}
                    className="text-xs font-bold text-[#2563EB]"
                  >
                    {sortHigh ? t('అధిక ధర', 'Highest Price') : t('తక్కువ ధర', 'Lowest Price')}
                  </button>
                </div>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {sortedRecords.map((r, i) => (
                    <div key={`${r.market}-${i}`} className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2">
                      <div>
                        <p className="text-sm font-bold text-gray-900">{r.market}</p>
                        <p className="text-[10px] text-gray-500">{r.district}, {r.state} • {r.arrival_date}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-extrabold text-[#16A34A]">₹{(r.modal_price / 100).toFixed(2)}/kg</p>
                        <p className="text-[10px] text-gray-500">₹{r.modal_price}/q</p>
                        {r.isEstimated && (
                          <span className="text-[9px] text-amber-700">est.</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {modalType && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-lg border border-gray-100 p-4 space-y-3 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">
                {modalType === 'state' ? t('రాష్ట్రం', 'State') : modalType === 'district' ? t('జిల్లా', 'District') : t('మార్కెట్', 'Market')}
              </p>
              <button
                type="button"
                onClick={closeModal}
                className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                value={modalQuery}
                onChange={(e) => setModalQuery(e.target.value)}
                placeholder={t('వెతకండి', 'Search')}
                className="w-full h-11 rounded-xl border border-gray-200 pl-10 pr-3 text-gray-900"
              />
            </div>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {filteredModalOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => selectOption(opt)}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50"
                >
                  {opt}
                </button>
              ))}
              {filteredModalOptions.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-4">{t('ఫలితాలు లేవు', 'No results')}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function FilterPill({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-700"
    >
      <span className="truncate">{label}: {value}</span>
      <ChevronDown className="h-3 w-3 shrink-0" />
    </button>
  )
}

function PriceCard({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className={`rounded-xl p-3 text-center border ${highlight ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-50 border-gray-100'}`}>
      <p className="text-[10px] font-bold text-gray-600">{label}</p>
      <p className={`text-sm font-extrabold ${highlight ? 'text-[#16A34A]' : 'text-gray-900'}`}>₹{value}</p>
      <p className="text-[9px] text-gray-400">/quintal</p>
    </div>
  )
}