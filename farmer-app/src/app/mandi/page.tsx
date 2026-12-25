'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Search,
  Volume2,
  RefreshCw,
  ChevronDown,
  X,
} from 'lucide-react'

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
}

type CropItem = {
  te: string
  en: string
  emoji: string
  commodity: string
  category: 'veg' | 'fruit' | 'grain' | 'spice' | 'other'
}

const CROPS: CropItem[] = [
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
  { te: 'అరటి', en: 'Banana', emoji: '🍌', commodity: 'Banana', category: 'fruit' },
  { te: 'మామిడి', en: 'Mango', emoji: '🥭', commodity: 'Mango', category: 'fruit' },
  { te: 'బొప్పాయి', en: 'Papaya', emoji: '🍈', commodity: 'Papaya', category: 'fruit' },
  { te: 'దానిమ్మ', en: 'Pomegranate', emoji: '🍎', commodity: 'Pomegranate', category: 'fruit' },
  { te: 'బత్తాయి', en: 'Sweet Lime (Mosambi)', emoji: '🍊', commodity: 'Sweet Lime', category: 'fruit' },
  { te: 'పుచ్చకాయ', en: 'Watermelon', emoji: '🍉', commodity: 'Watermelon', category: 'fruit' },
  { te: 'జామ', en: 'Guava', emoji: '🍐', commodity: 'Guava', category: 'fruit' },
  { te: 'వరి', en: 'Paddy (Sonamasuri)', emoji: '🌾', commodity: 'Paddy', category: 'grain' },
  { te: 'జొన్న', en: 'Jowar (Sorghum)', emoji: '🌾', commodity: 'Jowar', category: 'grain' },
  { te: 'మొక్కజొన్న', en: 'Maize', emoji: '🌽', commodity: 'Maize', category: 'grain' },
  { te: 'గోధుమ', en: 'Wheat', emoji: '🌾', commodity: 'Wheat', category: 'grain' },
  { te: 'సజ్జ', en: 'Bajra', emoji: '🌾', commodity: 'Bajra', category: 'grain' },
  { te: 'రాగి', en: 'Ragi', emoji: '🌾', commodity: 'Ragi', category: 'grain' },
  { te: 'కంది', en: 'Red Gram (Toor)', emoji: '🫘', commodity: 'Red Gram', category: 'grain' },
  { te: 'ఎండు మిర్చి', en: 'Dry Red Chilli (Teja)', emoji: '🌶️', commodity: 'Dry Red Chilli', category: 'spice' },
  { te: 'పసుపు', en: 'Turmeric', emoji: '🟡', commodity: 'Turmeric', category: 'spice' },
  { te: 'ధనియాలు', en: 'Coriander', emoji: '🌿', commodity: 'Coriander', category: 'spice' },
  { te: 'వెల్లుల్లి', en: 'Garlic', emoji: '🧄', commodity: 'Garlic', category: 'spice' },
  { te: 'అల్లం', en: 'Ginger', emoji: '🫚', commodity: 'Ginger', category: 'spice' },
  { te: 'చింతపండు', en: 'Tamarind', emoji: '🟤', commodity: 'Tamarind', category: 'spice' },
  { te: 'వేరుశనగ', en: 'Groundnut', emoji: '🥜', commodity: 'Ground Nut', category: 'other' },
  { te: 'పత్తి', en: 'Cotton', emoji: '☁️', commodity: 'Cotton', category: 'other' },
  { te: 'పొద్దుతిరుగుడు', en: 'Sunflower', emoji: '🌻', commodity: 'Sunflower', category: 'other' },
  { te: 'నువ్వులు', en: 'Sesame', emoji: '🌾', commodity: 'Sesame', category: 'other' },
]

const STATES = [
  'Andhra Pradesh', 'Telangana', 'Karnataka', 'Tamil Nadu', 'Maharashtra',
  'Madhya Pradesh', 'Uttar Pradesh', 'Rajasthan', 'Gujarat', 'Punjab',
  'Haryana', 'Bihar', 'West Bengal', 'Odisha', 'Kerala', 'Assam',
]

const STATE_DISTRICTS: Record<string, string[]> = {
  'Andhra Pradesh': [
    'Anantapur', 'Chittoor', 'East Godavari', 'Eluru', 'Guntur', 'Kadapa',
    'Kakinada', 'Kurnool', 'Nandyal', 'Nellore', 'NTR', 'Palnadu', 'Prakasam',
    'Sri Sathya Sai', 'Srikakulam', 'Tirupati', 'Visakhapatnam', 'Vizianagaram', 'West Godavari',
  ],
  Karnataka: [
    'Bagalkot', 'Ballari', 'Bellary', 'Belagavi', 'Bengaluru Rural', 'Bengaluru Urban',
    'Bidar', 'Chamarajanagar', 'Chikkaballapur', 'Chikkamagaluru', 'Chitradurga',
    'Dakshina Kannada', 'Davanagere', 'Dharwad', 'Gadag', 'Hassan', 'Haveri',
    'Kalaburagi', 'Kodagu', 'Kolar', 'Koppal', 'Mandya', 'Mysuru', 'Raichur',
    'Ramanagara', 'Shivamogga', 'Tumakuru', 'Udupi', 'Uttara Kannada', 'Vijayapura', 'Vijayanagara', 'Yadgir',
  ],
  Telangana: [
    'Adilabad', 'Bhadradri Kothagudem', 'Hyderabad', 'Jagtial', 'Jangaon', 'Kamareddy',
    'Karimnagar', 'Khammam', 'Mahabubnagar', 'Mancherial', 'Medak', 'Medchal',
    'Nalgonda', 'Nizamabad', 'Peddapalli', 'Rangareddy', 'Sangareddy', 'Siddipet',
    'Suryapet', 'Vikarabad', 'Warangal',
  ],
  'Tamil Nadu': [
    'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore', 'Dharmapuri',
    'Dindigul', 'Erode', 'Kanchipuram', 'Kanyakumari', 'Karur', 'Krishnagiri',
    'Madurai', 'Nagapattinam', 'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai',
    'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi', 'Thanjavur',
    'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli', 'Tiruppur', 'Tiruvallur',
    'Tiruvannamalai', 'Vellore', 'Viluppuram', 'Virudhunagar',
  ],
}

export default function MandiPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [selectedCrop, setSelectedCrop] = useState<CropItem>(CROPS[0])
  const [category, setCategory] = useState<string>('All')
  const [stateFilter, setStateFilter] = useState<string>('Andhra Pradesh')
  const [districtFilter, setDistrictFilter] = useState<string>('All')
  const [marketFilter, setMarketFilter] = useState<string>('All')

  const [stateRecords, setStateRecords] = useState<MandiRecord[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [missingKey, setMissingKey] = useState<boolean>(false)
  const [stale, setStale] = useState<boolean>(false)
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null)

  const [sortHigh, setSortHigh] = useState<boolean>(true)
  const reqIdRef = useRef(0)

  const [modalType, setModalType] = useState<'state' | 'district' | 'market' | null>(null)
  const [modalQuery, setModalQuery] = useState('')

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  const fetchRates = async () => {
    const myReq = ++reqIdRef.current
    setLoading(true)
    setError(null)
    setMissingKey(false)
    setStale(false)
    setFallbackMessage(null)
    try {
      const params = new URLSearchParams()
      params.set('state', stateFilter)
      params.set('commodity', selectedCrop.commodity)
      if (districtFilter !== 'All') params.set('district', districtFilter)
      if (marketFilter !== 'All') params.set('market', marketFilter)

      const res = await fetch(`/api/mandi?${params.toString()}`, { cache: 'no-store' })
      const data = await res.json().catch(() => null)
      if (myReq !== reqIdRef.current) return
      if (!res.ok) {
        if (data?.error === 'MISSING_API_KEY') {
          setMissingKey(true)
          setError(data.details || data.message || 'Missing API key.')
        } else {
          setError(t('రేట్లు లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి.', 'Could not load rates. Please retry.'))
        }
        setStateRecords([])
        return
      }
      const live: MandiRecord[] = Array.isArray(data?.records) ? data.records : []
      setStale(Boolean(data?.stale))
      if (data?.message && live.length > 0) {
        setFallbackMessage(String(data.message))
      }

      // API ఇప్పటికే 3-స్టెప్ ఫాల్‌బ్యాక్ చేస్తుంది కాబట్టి నేరుగా సేవ్ చేస్తున్నాము
      setStateRecords(live)
    } catch {
      if (myReq !== reqIdRef.current) return
      setError(t('నెట్‌వర్క్ లోపం.', 'Network error.'))
      setStateRecords([])
    } finally {
      if (myReq === reqIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    fetchRates()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCrop, stateFilter, districtFilter, marketFilter])

  const districtOptions = useMemo(() => {
    const fromLive = stateRecords.map((r) => r.district.trim()).filter(Boolean)
    const fromStatic = STATE_DISTRICTS[stateFilter] || []
    const unique = Array.from(new Set([...fromLive, ...fromStatic])).sort()
    return ['All', ...unique]
  }, [stateRecords, stateFilter])

  const marketOptions = useMemo(() => {
    const unique = Array.from(new Set(stateRecords.map((r) => r.market.trim()).filter(Boolean))).sort()
    return ['All', ...unique]
  }, [stateRecords])

  // API ఇప్పటికే జిల్లా/మార్కెట్/రాష్ట్రం ఫిల్టర్ & ఫాల్‌బ్యాక్ చేసి ఇస్తుంది
  const records = stateRecords
  const selectedRate = records[0] || null

  const sortedRecords = useMemo(() => {
    return [...records].sort((a, b) =>
      sortHigh ? b.modal_price - a.modal_price : a.modal_price - b.modal_price,
    )
  }, [records, sortHigh])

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
    } else if (modalType === 'district') {
      setDistrictFilter(val)
      setMarketFilter('All')
    } else if (modalType === 'market') {
      setMarketFilter(val)
    }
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
            {(fallbackMessage || stale) && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 font-bold">
                {fallbackMessage || t('చివరిగా వచ్చిన రేట్లు', 'Last received rates')}
              </div>
            )}

            {selectedRate && (
              <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500">
                      {selectedRate.market}, {selectedRate.district} ({selectedRate.state})
                    </p>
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
              <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center space-y-3">
                <p className="text-sm text-gray-600">
                  {t(
                    `${selectedCrop.te} డేటా అప్‌డేట్ అవుతోంది. దయచేసి కొద్దిసేపట్లో మళ్లీ చెక్ చేయండి.`,
                    `${selectedCrop.en} data is updating. Please check again shortly.`,
                  )}
                </p>
                <div className="flex gap-2">
                  {districtFilter !== 'All' && (
                    <button
                      type="button"
                      onClick={() => {
                        setDistrictFilter('All')
                        setMarketFilter('All')
                      }}
                      className="flex-1 h-11 rounded-full border border-emerald-600 text-emerald-700 font-bold text-sm"
                    >
                      {t('అన్ని జిల్లాలు', 'All Districts')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={fetchRates}
                    className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-full bg-emerald-600 text-white font-bold text-sm"
                  >
                    <RefreshCw className="h-4 w-4" />
                    {t('మళ్లీ చెక్ చేయండి', 'Check again')}
                  </button>
                </div>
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