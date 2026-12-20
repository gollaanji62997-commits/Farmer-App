'use client'

import { useEffect, useState } from 'react'
import {
  Sprout,
  Mic,
  ScanLine,
  Gavel,
  Truck,
  Landmark,
  Home as HomeIcon,
  MapPin,
  Star,
  BadgeCheck,
  CloudRain,
  Sun,
  Cloud,
  ChevronRight,
  CheckCircle2,
  Bell,
  Sparkles,
  Leaf,
  MoreHorizontal,
  TrendingUp,
  Users,
  ShoppingBag,
} from 'lucide-react'
import MandiLiveWidget from '@/components/MandiLiveWidget'
import VoiceWeatherGuard from '@/components/modules/VoiceWeatherGuard'
import LeafDiseaseDiagnostic from '@/components/modules/LeafDiseaseDiagnostic'
import TransportPooling from '@/components/modules/TransportPooling'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import RoleAvatar from '@/components/common/RoleAvatar'
import BottomNav from '@/components/home/BottomNav'
import ProfileDialog from '@/components/home/ProfileDialog'
import { Card, SectionHeading, ActionCard } from '@/components/home/ui'
import { loadLangFromStorage, useI18nStore } from '@/stores/i18n-store'
import { useActiveProfileDetails } from '@/stores/useProfileStore'
import { loadBidRecords, paymentModeLabel, type PaymentMode } from '@/lib/payment-modes'
import { isBuyerVerified, getBuyerRating, hasTimelyPayment } from '@/lib/buyer-trust'
import { loadPoolLots, createPoolLot, joinPoolLot, totalPooled, type PoolLot } from '@/lib/group-lots'

const WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=13.5503&longitude=78.5029&current=temperature_2m,weather_code&timezone=auto'

const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99])

type Offer = {
  id: string
  buyer: string
  place: string
  distance: string
  crop: string
  price: string
  qty: string
  rating: number
  paymentMode?: PaymentMode
}

const OFFERS: Offer[] = [
  {
    id: 'o1',
    buyer: 'Madanapalle Buyer',
    place: 'Madanapalle mandi',
    distance: '12 km away',
    crop: 'Tomato',
    price: '₹30/kg',
    qty: '10 quintals',
    rating: 4.8,
  },
  {
    id: 'o2',
    buyer: 'Sri Balaji Vegetables',
    place: 'Madanapalle',
    distance: '4.2 km away',
    crop: 'Onion',
    price: '₹22/kg',
    qty: '8 quintals',
    rating: 4.6,
  },
  {
    id: 'o3',
    buyer: 'Kurnool Fresh Traders',
    place: 'Kurnool',
    distance: '9.1 km away',
    crop: 'Chilli',
    price: '₹92/kg',
    qty: '5 quintals',
    rating: 4.7,
  },
]

const SCHEMES = [
  { name: 'PM-KISAN', detail: '₹6,000 per year in 3 instalments', status: 'Instalment 2 credited' },
  { name: 'YSR Rythu Bharosa', detail: '₹13,500 per year for eligible farmers', status: 'Next payment in March' },
  { name: 'Crop Insurance (PMFBY)', detail: 'Cover for tomato and onion crop loss', status: 'Enrol before 31 Jan' },
]

export default function FarmerView() {
  const setLang = useI18nStore((s) => s.setLang)
  const profile = useActiveProfileDetails()
  // Home reads English first. Telugu comes from the EN / TE pill.
  const [lang, setLocalLang] = useState<string>('en')
  const [whatsappAlerts, setWhatsappAlerts] = useState(false)
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [transportOpen, setTransportOpen] = useState(false)
  const [schemesOpen, setSchemesOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [accepted, setAccepted] = useState<string[]>([])
  const [poolLots, setPoolLots] = useState<PoolLot[]>([])
  const [poolForm, setPoolForm] = useState({ crop: '', village: '', targetQuantity: '', unit: 'bags', closingDate: '' })
  const [joinInputs, setJoinInputs] = useState<Record<string, string>>({})
  const [offers, setOffers] = useState<Offer[]>(() => {
    const base = OFFERS.map((o) => ({ ...o, paymentMode: o.paymentMode ?? 'cash_farm_gate' }))
    const bids = loadBidRecords().map((b) => ({
      id: b.id,
      buyer: 'Buyer',
      place: 'Marketplace',
      distance: '',
      crop: b.lotTitle,
      price: '',
      qty: '',
      rating: 0,
      paymentMode: b.paymentMode,
    }))
    return [...bids, ...base]
  })
  const [dealNote, setDealNote] = useState<string | null>(null)
  const [temperature, setTemperature] = useState('26°C')
  const [condition, setCondition] = useState('Clear')
  const [ConditionIcon, setConditionIcon] = useState<typeof Sun>(Sun)

  useEffect(() => {
    setLocalLang(loadLangFromStorage() ?? 'en')
    setPoolLots(loadPoolLots())
  }, [])

  const changeLang = (next: string) => {
    setLocalLang(next)
    setLang(next as any)
  }

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    fetch(WEATHER_URL, { signal: controller.signal, cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json) return
        const temp = Number(json?.current?.temperature_2m)
        const code = Number(json?.current?.weather_code)
        if (Number.isFinite(temp)) setTemperature(`${Math.round(temp)}°C`)
        if (RAIN_CODES.has(code)) {
          setCondition('Rain')
          setConditionIcon(CloudRain)
        } else if (code === 2 || code === 3) {
          setCondition('Cloudy')
          setConditionIcon(Cloud)
        } else {
          setCondition('Clear')
          setConditionIcon(Sun)
        }
      })
      .catch(() => {
        // Keep the clear-weather fallback.
      })
      .finally(() => clearTimeout(timer))
    return () => {
      active = false
      controller.abort()
      clearTimeout(timer)
    }
  }, [])

  const acceptOffer = (offer: Offer) => {
    setAccepted((prev) => (prev.includes(offer.id) ? prev : [...prev, offer.id]))
    setDealNote(
      lang === 'te'
        ? `${offer.buyer} కు ఆఫర్ అభ్యర్థన పంపబడింది.`
        : `Offer request sent to ${offer.buyer}.`,
    )
  }

  const scrollToOffers = () => {
    document.getElementById('offers')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ECFDF5] via-[#F7FEE7] to-[#FFFBEB] pb-28 text-gray-900">
      <header className="mx-auto w-full max-w-md px-4 pt-4">
        <div className="rounded-3xl border border-emerald-100/80 bg-white p-4 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
          {/* Brand row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm">
                <Sprout className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-lg font-extrabold leading-tight tracking-tight text-[#15803D]">
                  FreshFarm <span className="text-gray-900">AI</span>
                </p>
                <p className="text-[11px] font-medium text-gray-500">Your farm, your price</p>
              </div>
            </div>

            <div className="flex shrink-0 rounded-full border border-gray-200 bg-white p-0.5 text-[11px] font-bold shadow-sm">
              <button
                type="button"
                onClick={() => changeLang('en')}
                aria-pressed={lang === 'en'}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  lang === 'en' ? 'bg-[#15803D] text-white' : 'text-gray-500'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => changeLang('te')}
                aria-pressed={lang === 'te'}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  lang === 'te' ? 'bg-[#15803D] text-white' : 'text-gray-500'
                }`}
              >
                TE
              </button>
            </div>
          </div>

          {/* Greeting + avatar */}
          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-xl font-extrabold tracking-tight text-gray-900">
                {lang === 'te' ? 'నమస్కారం, ' : 'Namaskaram, '}{profile.name} 🙏
              </h1>
              <p className="mt-1 flex items-center gap-1.5 truncate text-xs font-medium text-gray-500">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                {profile.name} · {profile.place}
              </p>
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-[#15803D]">
                <Sprout className="h-3 w-3" />
                Farmer
              </span>
            </div>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label="Open profile"
              className="shrink-0 rounded-full ring-2 ring-[#15803D]/20 transition-transform active:scale-95"
            >
              <RoleAvatar role="farmer" size={48} />
            </button>
          </div>

          {/* Weather, Voice AI, bell */}
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-[#F2F7F4] px-3 py-1.5 text-xs font-semibold text-gray-700">
              <ConditionIcon className="h-4 w-4 text-amber-500" />
              {temperature} • {condition}
            </span>
            <button
              type="button"
              onClick={() => setVoiceOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#166534]"
            >
              <Mic className="h-4 w-4" />
              {lang === 'te' ? 'వాయిస్ AI' : 'Voice AI'}
            </button>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
              🏆 Rewards 120
            </span>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-colors hover:text-[#15803D]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md space-y-5 px-4 pt-4">
        <section className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 p-4 text-white shadow-lg">
          <div className="min-w-0">
            <p className="text-sm font-extrabold">Get WhatsApp Price & Weather Alerts</p>
            <p className="mt-0.5 text-[11px] text-emerald-50">Daily mandi prices, rain alerts and selling tips on WhatsApp.</p>
          </div>
          <button
            type="button"
            onClick={() => setWhatsappAlerts((v) => !v)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition-colors ${whatsappAlerts ? 'bg-white text-emerald-700' : 'bg-amber-400 text-emerald-950'}`}
          >
            {whatsappAlerts ? 'On' : 'Turn on'}
          </button>
        </section>

        <MandiLiveWidget />

        {/* 4 vibrant quick actions */}
        <section>
          <SectionHeading title={lang === 'te' ? 'పనులు' : 'Quick actions'} />
          <div className="grid grid-cols-4 gap-2">
            <button type="button" onClick={() => { window.location.href = '/sell' }} className="flex flex-col items-center gap-1.5 rounded-2xl border border-amber-100 bg-white p-2.5 shadow-sm active:scale-95">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><ShoppingBag className="h-5 w-5" /></span>
              <span className="text-[10px] font-bold leading-tight text-gray-900">Sell Crop</span>
            </button>
            <button type="button" onClick={() => setCameraOpen(true)} className="flex flex-col items-center gap-1.5 rounded-2xl border border-emerald-100 bg-white p-2.5 shadow-sm active:scale-95">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"><ScanLine className="h-5 w-5" /></span>
              <span className="text-[10px] font-bold leading-tight text-gray-900">Crop Doctor</span>
            </button>
            <button type="button" onClick={() => { window.location.href = '/mandi' }} className="flex flex-col items-center gap-1.5 rounded-2xl border border-blue-100 bg-white p-2.5 shadow-sm active:scale-95">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700"><TrendingUp className="h-5 w-5" /></span>
              <span className="text-[10px] font-bold leading-tight text-gray-900">Live Mandi</span>
            </button>
            <button type="button" onClick={() => document.getElementById('pool')?.scrollIntoView({ behavior: 'smooth' })} className="flex flex-col items-center gap-1.5 rounded-2xl border border-teal-100 bg-white p-2.5 shadow-sm active:scale-95">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-100 text-teal-700"><Users className="h-5 w-5" /></span>
              <span className="text-[10px] font-bold leading-tight text-gray-900">Pool Lot</span>
            </button>
          </div>
        </section>

        {/* Tips & Alerts for You */}
        <section>
          <SectionHeading title="Tips & Alerts for You" />
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {(lang === 'te'
              ? [
                  'టమేటా పంటకు ఉదయం నీరు ఇవ్వండి, మధ్యాహ్నం పిచికారీ చేయవద్దు.',
                  'మండి ధరలు పెరిగినప్పుడు నేరుగా కొనుగోలుదారులకు అమ్మండి.',
                  'పూల్ లాట్ ద్వారా రవాణా ఖర్చును తగ్గించండి.',
                ]
              : [
                  'Water tomato early morning; avoid midday spraying.',
                  'Sell directly to buyers when mandi prices rise.',
                  'Use Pool Lot to reduce transport cost.',
                ]).map((tip, idx) => (
              <article key={idx} className="w-60 shrink-0 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-[#15803D]">Tip {idx + 1}</p>
                <p className="mt-1 text-sm font-medium text-gray-800">{tip}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Nearby buyer offers */}
        <section id="offers" className="scroll-mt-4">
          <SectionHeading
            title={lang === 'te' ? 'ప్రక్కనే కొనుగోలుదారుల ఆఫర్లు' : 'Nearby buyer offers'}
            action={
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                <BadgeCheck className="h-3 w-3" /> Verified
              </span>
            }
          />

          <Card>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <Gavel className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate text-sm font-bold text-gray-900">
                    {offers[0]?.buyer}
                    <BadgeCheck className="h-4 w-4 shrink-0 text-[#15803D]" />
                  </p>
                  <p className="mt-0.5 truncate text-xs text-gray-500">
                    {offers[0]?.place} · {offers[0]?.distance}
                  </p>
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                    {offers[0]?.rating}
                  </span>
                  <span className="mt-1.5 inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                    {paymentModeLabel(offers[0]?.paymentMode ?? 'cash_farm_gate', lang)}
                  </span>
                  {isBuyerVerified(offers[0]?.buyer || '') && (
                    <span className="mt-1.5 inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      ✓ Verified Buyer
                    </span>
                  )}
                  {(() => {
                    const rating = getBuyerRating(offers[0]?.buyer || '')
                    if (rating === null) return null
                    return (
                      <span className="mt-1.5 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                        {rating.toFixed(1)} ★{hasTimelyPayment(offers[0]?.buyer || '') ? ' · Timely Payment' : ''}
                      </span>
                    )
                  })()}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                      {offers[0]?.crop}
                </p>
                <p className="text-2xl font-extrabold tracking-tight text-[#15803D]">{offers[0]?.price}</p>
                <p className="text-[11px] text-gray-500">{offers[0]?.qty}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => offers[0] && acceptOffer(offers[0])}
              className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                accepted.includes(OFFERS[0].id)
                  ? 'border border-emerald-200 bg-emerald-50 text-[#15803D]'
                  : 'bg-[#15803D] text-white hover:bg-[#166534]'
              }`}
            >
              {accepted.includes(OFFERS[0].id) ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> {lang === 'te' ? 'ఆఫర్ అంగీకరించబడింది' : 'Offer accepted'}
                </>
              ) : (
                <>
                  {lang === 'te' ? 'ఆఫర్ అంగీకరించండి' : 'Accept Offer'}
                  <ChevronRight className="h-4 w-4" />
                </>
              )}
            </button>
          </Card>

          <div className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {offers.slice(1).map((offer) => (
              <article
                key={offer.id}
                className="w-[210px] shrink-0 rounded-2xl border border-emerald-100 bg-white p-4 shadow-[0_8px_30px_rgb(0,0,0,0.06)]"
              >
                <p className="flex items-center gap-1 truncate text-[12px] font-bold text-gray-900">
                  {offer.buyer}
                  <BadgeCheck className="h-3 w-3 shrink-0 text-emerald-600" />
                </p>
                <p className="mt-0.5 truncate text-[10px] text-gray-500">
                  {offer.place} · {offer.distance}
                </p>
                <span className="mt-1 inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                  {paymentModeLabel(offer.paymentMode ?? 'cash_farm_gate', lang)}
                </span>
                {isBuyerVerified(offer.buyer) && (
                  <span className="mt-1 inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    ✓ Verified Buyer
                  </span>
                )}
                {(() => {
                  const rating = getBuyerRating(offer.buyer)
                  if (rating === null) return null
                  return (
                    <span className="mt-1 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                      {rating.toFixed(1)} ★{hasTimelyPayment(offer.buyer) ? ' · Timely Payment' : ''}
                    </span>
                  )
                })()}
                <div className="mt-2 flex items-end justify-between">
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-gray-400">{offer.crop}</p>
                    <p className="text-sm font-extrabold text-[#15803D]">{offer.price}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => acceptOffer(offer)}
                    className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-colors ${
                      accepted.includes(offer.id)
                        ? 'bg-emerald-50 text-[#15803D]'
                        : 'bg-gray-900 text-white hover:bg-gray-700'
                    }`}
                  >
                    {accepted.includes(offer.id) ? 'Sent ✓' : 'Accept'}
                  </button>
                </div>
              </article>
            ))}
          </div>

          {dealNote && <p className="mt-2 text-[11px] font-medium text-[#15803D]">{dealNote}</p>}
        </section>

        {/* Pool / Group Lot */}
        <section id="pool">
          <SectionHeading title="Pool / Group Lot" />
          <Card className="p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={poolForm.crop}
                onChange={(e) => setPoolForm({ ...poolForm, crop: e.target.value })}
                placeholder="Crop"
                className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={poolForm.village}
                onChange={(e) => setPoolForm({ ...poolForm, village: e.target.value })}
                placeholder="Village"
                className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={poolForm.targetQuantity}
                onChange={(e) => setPoolForm({ ...poolForm, targetQuantity: e.target.value })}
                placeholder="Target quantity"
                className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
              <select
                value={poolForm.unit}
                onChange={(e) => setPoolForm({ ...poolForm, unit: e.target.value })}
                className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
              >
                <option value="bags">bags</option>
                <option value="quintal">quintal</option>
                <option value="kg">kg</option>
              </select>
              <input
                type="date"
                value={poolForm.closingDate}
                onChange={(e) => setPoolForm({ ...poolForm, closingDate: e.target.value })}
                className="rounded-xl border border-gray-200 px-3 py-2 text-sm sm:col-span-2"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!poolForm.crop.trim() || !poolForm.village.trim() || !poolForm.targetQuantity) return
                createPoolLot({
                  crop: poolForm.crop.trim(),
                  village: poolForm.village.trim(),
                  targetQuantity: Number(poolForm.targetQuantity),
                  unit: poolForm.unit,
                  closingDate: poolForm.closingDate,
                })
                setPoolLots(loadPoolLots())
                setPoolForm({ crop: '', village: '', targetQuantity: '', unit: 'bags', closingDate: '' })
              }}
              className="w-full rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#166534]"
            >
              Create Village Pool Lot
            </button>
          </Card>

          <div className="mt-3 space-y-2.5">
            {poolLots.map((lot) => {
              const pooled = totalPooled(lot)
              const pct = lot.targetQuantity > 0 ? Math.min(100, (pooled / lot.targetQuantity) * 100) : 0
              return (
                <Card key={lot.id} className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-gray-900">{lot.crop} · {lot.village}</p>
                      <p className="text-[11px] text-gray-500">{pooled} / {lot.targetQuantity} {lot.unit} pooled from {lot.contributions.length} farmers</p>
                    </div>
                    <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">Village Pool Lot</span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-gray-100">
                    <div className="h-2 rounded-full bg-[#15803D]" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="number"
                      value={joinInputs[lot.id] || ''}
                      onChange={(e) => setJoinInputs({ ...joinInputs, [lot.id]: e.target.value })}
                      placeholder={`Qty (${lot.unit})`}
                      className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const qty = Number(joinInputs[lot.id] || 0)
                        if (!qty) return
                        joinPoolLot(lot.id, 'Farmer', qty)
                        setPoolLots(loadPoolLots())
                        setJoinInputs({ ...joinInputs, [lot.id]: '' })
                      }}
                      className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
                    >
                      Join Pool
                    </button>
                  </div>
                </Card>
              )
            })}
            {poolLots.length === 0 && (
              <p className="text-center text-xs text-gray-500">No pool lots yet.</p>
            )}
          </div>
        </section>

        <p className="px-1 text-center text-[10px] text-gray-400">
          FreshFarm AI · Mandi, weather and buyer data are samples for this demo
        </p>
      </main>

      <BottomNav
        tabs={[
          {
            key: 'home',
            label: 'Home',
            icon: HomeIcon,
            active: true,
            onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
          },
          {
            key: 'mandi',
            label: 'Mandi',
            icon: Gavel,
            onClick: () => { window.location.href = '/mandi' },
          },
          { key: 'sellai', label: 'Sell / AI', icon: Sparkles, onClick: () => { window.location.href = '/sell' } },
          { key: 'advisory', label: 'Advisory', icon: Leaf, onClick: () => { window.location.href = '/advisory' } },
          { key: 'more', label: 'More', icon: MoreHorizontal, onClick: () => { window.location.href = '/profile' } },
        ]}
      />

      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />

      <Dialog open={voiceOpen} onOpenChange={setVoiceOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle>Voice AI · Weather &amp; Advisory</DialogTitle>
          </DialogHeader>
          <VoiceWeatherGuard />
        </DialogContent>
      </Dialog>

      <Dialog open={cameraOpen} onOpenChange={setCameraOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle>AI Leaf Scan</DialogTitle>
          </DialogHeader>
          <LeafDiseaseDiagnostic />
        </DialogContent>
      </Dialog>

      <Dialog open={transportOpen} onOpenChange={setTransportOpen}>
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle>Shared Transport</DialogTitle>
          </DialogHeader>
          <TransportPooling />
        </DialogContent>
      </Dialog>

      <Dialog open={schemesOpen} onOpenChange={setSchemesOpen}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle>Govt Schemes &amp; Advisory</DialogTitle>
          </DialogHeader>
          <div className="space-y-2.5">
            {SCHEMES.map((scheme) => (
              <div key={scheme.name} className="rounded-xl border border-gray-100 bg-[#F7FAF7] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-gray-900">{scheme.name}</p>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                    <CheckCircle2 className="h-3 w-3" /> Active
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-600">{scheme.detail}</p>
                <p className="mt-1 text-[10px] font-medium text-amber-600">{scheme.status}</p>
              </div>
            ))}
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">
              Ask your village agriculture assistant to check your eligibility before you apply. Do not pay any agent.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
