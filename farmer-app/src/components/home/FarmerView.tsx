'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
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
  Sparkles,
  Leaf,
  MoreHorizontal,
  TrendingUp,
  Users,
  ShoppingBag,
  Droplets,
  Beaker,
  Plane,
  Warehouse,
  Pill,
  Wrench,
  ShieldCheck,
  Radio,
  Package,
  Camera,
  Navigation,
  X,
  Loader2,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import RoleAvatar from '@/components/common/RoleAvatar'
import BottomNav from '@/components/home/BottomNav'
import ProfileDialog from '@/components/home/ProfileDialog'
import { Card } from '@/components/home/ui'
import { Badge } from '@/components/ui/badge'
import { loadLangFromStorage, useI18nStore } from '@/stores/i18n-store'
import { useActiveProfileDetails } from '@/stores/useProfileStore'
import { useAuthStore } from '@/stores/auth-store'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import VoiceWeatherGuard from '@/components/modules/VoiceWeatherGuard'
import LeafDiseaseDiagnostic from '@/components/modules/LeafDiseaseDiagnostic'
import TransportPooling from '@/components/modules/TransportPooling'
import PriceForecastCard from '@/components/modules/PriceForecastCard'
import MandiLiveWidget from '@/components/MandiLiveWidget'

const TELUGU_FONT = 'var(--font-noto-telugu), var(--font-inter), sans-serif'

const WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=13.5503&longitude=78.5029&current=temperature_2m,weather_code&timezone=auto'

const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99])

export default function FarmerView() {
  const router = useRouter()
  const setLang = useI18nStore((s) => s.setLang)
  const profile = useActiveProfileDetails()
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const [lang, setLocalLang] = useState<string>('en')
  const [temperature, setTemperature] = useState('26°C')
  const [condition, setCondition] = useState('Clear')
  const [ConditionIcon, setConditionIcon] = useState<typeof Sun>(Sun)

  // modal states
  const [profileOpen, setProfileOpen] = useState(false)
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [auctionOpen, setAuctionOpen] = useState(false)
  const [npkOpen, setNpkOpen] = useState(false)
  const [droneOpen, setDroneOpen] = useState(false)
  const [truckOpen, setTruckOpen] = useState(false)
  const [escrowOpen, setEscrowOpen] = useState(false)
  const [mandiOpen, setMandiOpen] = useState(false)
  const [gradingOpen, setGradingOpen] = useState(false)
  const [coldOpen, setColdOpen] = useState(false)
  const [inputsOpen, setInputsOpen] = useState(false)
  const [machineryOpen, setMachineryOpen] = useState(false)
  const [insuranceOpen, setInsuranceOpen] = useState(false)
  const [speakOpen, setSpeakOpen] = useState(false)

  // speak-to-sell state
  const [voiceText, setVoiceText] = useState('')
  const [listening, setListening] = useState(false)
  const [parsed, setParsed] = useState<{ crop: string; qty: string; price: string; location: string }>({
    crop: '',
    qty: '',
    price: '',
    location: user?.address || profile.place || '',
  })
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)
  const recognitionRef = useRef<any>(null)

  // drone form
  const [droneForm, setDroneForm] = useState({ acres: '', crop: '', date: '', subsidy: '30' })
  const [droneMsg, setDroneMsg] = useState<string | null>(null)
  // truck form
  const [truckForm, setTruckForm] = useState({ volume: '', unit: 'quintal', village: '', mandi: '' })
  const [truckMsg, setTruckMsg] = useState<string | null>(null)
  // grading
  const [gradePhoto, setGradePhoto] = useState<string | null>(null)
  const [gradeResult, setGradeResult] = useState<string | null>(null)
  // cold storage slot
  const [coldMsg, setColdMsg] = useState<string | null>(null)
  // machinery
  const [machineryMsg, setMachineryMsg] = useState<string | null>(null)
  // insurance
  const [insurancePhoto, setInsurancePhoto] = useState<string | null>(null)
  const [insuranceMsg, setInsuranceMsg] = useState<string | null>(null)
  // escrow/orders
  const [orders, setOrders] = useState<any[]>([])
  const [bids, setBids] = useState<any[]>([])
  const [mandiRates, setMandiRates] = useState<any[]>([])
  const [loadingData, setLoadingData] = useState(false)
  const [truckPools, setTruckPools] = useState<any[]>([])
  const [auctionLots, setAuctionLots] = useState<any[]>([])
  const [auctionBids, setAuctionBids] = useState<any[]>([])
  const [creatingLot, setCreatingLot] = useState(false)
  const [lotForm, setLotForm] = useState({ crop: '', qty: '', price: '', location: '' })
  const [soilValues, setSoilValues] = useState({ n: '42', p: '28', k: '180', ph: '6.8', moisture: '68' })

  useEffect(() => {
    setLocalLang(loadLangFromStorage() ?? 'en')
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
          setCondition('Rain'); setConditionIcon(CloudRain)
        } else if (code === 2 || code === 3) {
          setCondition('Cloudy'); setConditionIcon(Cloud)
        } else {
          setCondition('Clear'); setConditionIcon(Sun)
        }
      })
      .catch(() => {})
      .finally(() => clearTimeout(timer))
    return () => { active = false; controller.abort(); clearTimeout(timer) }
  }, [])

  const loadSupabaseData = async () => {
    if (!isSupabaseConfigured) return
    setLoadingData(true)
    try {
      const [oRes, bRes, mRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(20),
        supabase.from('bids').select('*').order('created_at', { ascending: false }).limit(20),
        supabase.from('mandi_rates').select('*').order('created_at', { ascending: false }).limit(20),
      ])
      if (oRes.data) setOrders(oRes.data)
      if (bRes.data) setBids(bRes.data)
      if (mRes.data) setMandiRates(mRes.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingData(false)
    }
  }

  useEffect(() => {
    if (auctionOpen || escrowOpen || mandiOpen) loadSupabaseData()
    if (auctionOpen) loadAuctionData()
    if (truckOpen) loadTruckPools()
    if (npkOpen) {
      try {
        const raw = localStorage.getItem('freshfarm_soil_report')
        if (raw) setSoilValues(JSON.parse(raw))
      } catch {}
    }
  }, [auctionOpen, escrowOpen, mandiOpen, truckOpen, npkOpen])

  const loadTruckPools = async () => {
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase
          .from('logistics_bookings')
          .select('*')
          .eq('vehicle_type', 'Truck')
          .order('created_at', { ascending: false })
        const pooled = (Array.isArray(data) ? data : []).filter((b: any) => b.pooled || b.is_pooled)
        setTruckPools(pooled)
      } else {
        const raw = localStorage.getItem('freshfarm_logistics_bookings')
        const parsed = raw ? JSON.parse(raw) : []
        setTruckPools((Array.isArray(parsed) ? parsed : []).filter((b: any) => b.pooled || b.is_pooled))
      }
    } catch {
      setTruckPools([])
    }
  }

  const loadAuctionData = async () => {
    try {
      if (isSupabaseConfigured) {
        const [lRes, bRes] = await Promise.all([
          supabase.from('harvest_lots').select('*').order('created_at', { ascending: false }),
          supabase.from('bids').select('*').order('created_at', { ascending: false }),
        ])
        setAuctionLots(Array.isArray(lRes.data) ? lRes.data : [])
        setAuctionBids(Array.isArray(bRes.data) ? bRes.data : [])
      } else {
        const rawLots = localStorage.getItem('freshfarm_harvest_lots')
        const rawBids = localStorage.getItem('freshfarm_bids')
        setAuctionLots(rawLots ? JSON.parse(rawLots) : [])
        setAuctionBids(rawBids ? JSON.parse(rawBids) : [])
      }
    } catch {
      setAuctionLots([])
      setAuctionBids([])
    }
  }

  const handleCreateLot = async () => {
    if (!lotForm.crop || !lotForm.qty || !lotForm.price) return
    setCreatingLot(true)
    try {
      const payload = {
        id: `lot-${Date.now()}`,
        farmer_id: user?.id || 'farmer',
        farmer_name: profile.name,
        crop_name: lotForm.crop,
        price_per_kg: Number(lotForm.price),
        quantity_kg: Number(lotForm.qty),
        location: lotForm.location,
        village: lotForm.location,
        district: lotForm.location,
        state: 'Andhra Pradesh',
        grade: 'A',
        created_at: new Date().toISOString(),
      }
      if (isSupabaseConfigured) {
        await supabase.from('harvest_lots').insert(payload)
      } else {
        const raw = localStorage.getItem('freshfarm_harvest_lots')
        const parsed = raw ? JSON.parse(raw) : []
        parsed.unshift(payload)
        localStorage.setItem('freshfarm_harvest_lots', JSON.stringify(parsed.slice(0, 50)))
      }
      await loadAuctionData()
    } catch (e) {
      console.error(e)
    } finally {
      setCreatingLot(false)
    }
  }

  const handlePlaceBid = async (lot: any) => {
    try {
      const payload = {
        id: `bid-${Date.now()}`,
        lot_id: lot.id,
        lot_title: lot.crop_name,
        buyer_id: user?.id || 'buyer',
        buyer_name: user?.name || 'Buyer',
        farmer_id: lot.farmer_id,
        bid_amount: Number(lot.price_per_kg || 0) + 2,
        quantity_kg: lot.quantity_kg,
        status: 'open',
        created_at: new Date().toISOString(),
      }
      if (isSupabaseConfigured) {
        await supabase.from('bids').insert(payload)
      } else {
        const raw = localStorage.getItem('freshfarm_bids')
        const parsed = raw ? JSON.parse(raw) : []
        parsed.unshift(payload)
        localStorage.setItem('freshfarm_bids', JSON.stringify(parsed.slice(0, 50)))
      }
      await loadAuctionData()
    } catch (e) {
      console.error(e)
    }
  }

  // Voice parsing
  const CROP_NAMES = [
    'tomato', 'onion', 'chilli', 'chili', 'potato', 'rice', 'paddy', 'wheat', 'cotton',
    'groundnut', 'maize', 'corn', 'turmeric', 'ginger', 'garlic', 'brinjal', 'eggplant',
    'okra', 'ladyfinger', 'mango', 'banana', 'grapes', 'papaya', 'sugarcane', 'soybean',
  ]
  const MANDI_NAMES = [
    'madanapalle', 'kurnool', 'anantapur', 'kadapa', 'chittoor', 'vijayawada', 'guntur',
    'nellore', 'tirupati', 'ongole', 'kakinada', 'visakhapatnam', 'srikakulam',
  ]
  const parseVoice = (text: string) => {
    const lower = text.toLowerCase()
    const qtyMatch = text.match(/(\d+(?:\.\d+)?)\s*(kg|kgs|kilogram|kilograms|quintal|quintals|q)\b/i)
    const priceMatch =
      text.match(/(?:rs|₹|rupees?|rupee)\s*(\d+(?:\.\d+)?)/i) ||
      text.match(/(\d+(?:\.\d+)?)\s*(?:rs|₹|rupees?|rupee|per\s*kg)\b/i)
    const cropMatch = CROP_NAMES.find((c) => new RegExp(`\\b${c}\\b`, 'i').test(lower))
    const locMatch = MANDI_NAMES.find((m) => new RegExp(`\\b${m}\\b`, 'i').test(lower))
    setParsed((prev) => ({
      crop: cropMatch ? cropMatch.charAt(0).toUpperCase() + cropMatch.slice(1) : '',
      qty: qtyMatch ? qtyMatch[1] : '',
      price: priceMatch ? priceMatch[1] : '',
      location: locMatch ? locMatch.charAt(0).toUpperCase() + locMatch.slice(1) : (prev.location || ''),
    }))
  }

  const startListening = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      alert(lang === 'te' ? 'ఈ బ్రౌజర్‌లో వాయిస్ సపోర్ట్ లేదు.' : 'Voice not supported in this browser.')
      return
    }
    const rec = new SR()
    rec.lang = lang === 'te' ? 'te-IN' : 'en-IN'
    rec.interimResults = false
    rec.onresult = (e: any) => {
      const t = e.results[0][0].transcript
      setVoiceText(t)
      parseVoice(t)
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    recognitionRef.current = rec
    setListening(true)
    rec.start()
  }

  const saveHarvestLot = async (crop: string, qty: string, price: string, location: string) => {
    setSaving(true)
    try {
      const qtyNum = parseFloat(qty.replace(/[^0-9.]/g, '')) || 0
      const priceNum = parseFloat(price) || 0
      if (isSupabaseConfigured) {
        await supabase.from('harvest_lots').insert({
          id: `lot-${Date.now()}`,
          farmer_id: user?.id || 'farmer',
          farmer_name: profile.name,
          crop_name: crop,
          price_per_kg: priceNum,
          quantity_kg: qtyNum,
          location,
          village: location,
          district: location,
          state: 'Andhra Pradesh',
          grade: 'A',
        })
      }
      setSavedMsg(lang === 'te' ? 'లిస్టింగ్ సేవ్ అయ్యింది!' : 'Listing saved!')
    } catch (e) {
      console.error(e)
      setSavedMsg(lang === 'te' ? 'సేవ్ విఫలమైంది.' : 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  const handleDroneBook = async () => {
    if (!droneForm.acres || !droneForm.crop || !droneForm.date) {
      setDroneMsg(lang === 'te' ? 'అన్ని ఫీల్డ్‌లు పూరించండి.' : 'Fill all fields.')
      return
    }
    try {
      if (isSupabaseConfigured) {
        await supabase.from('logistics_bookings').insert({
          id: `drone-${Date.now()}`,
          user_id: user?.id || 'farmer',
          crop_volume: Number(droneForm.acres),
          volume_unit: 'acres',
          pickup_village: droneForm.crop,
          vehicle_type: 'Drone',
          pooled: false,
          estimated_fare: Number(droneForm.subsidy),
          status: 'booked',
        })
      }
      setDroneMsg(lang === 'te' ? 'డ్రోన్ బుక్ అయ్యింది!' : 'Drone booked!')
    } catch (e) {
      console.error(e)
      setDroneMsg(lang === 'te' ? 'బుకింగ్ విఫలమైంది.' : 'Booking failed.')
    }
  }

  const handleTruckBook = async () => {
    if (!truckForm.volume || !truckForm.village || !truckForm.mandi) {
      setTruckMsg(lang === 'te' ? 'అన్ని ఫీల్డ్‌లు పూరించండి.' : 'Fill all fields.')
      return
    }
    const id = `truck-${Date.now()}`
    const payload = {
      id,
      user_id: user?.id || 'farmer',
      crop_volume: Number(truckForm.volume),
      volume_unit: truckForm.unit,
      pickup_village: truckForm.village,
      destination_mandi: truckForm.mandi,
      vehicle_type: 'Truck',
      pooled: true,
      is_pooled: true,
      quantity: Number(truckForm.volume),
      unit: truckForm.unit,
      from_location: truckForm.village,
      to_location: truckForm.mandi,
      status: 'booked',
      created_at: new Date().toISOString(),
    }
    let saved = false
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.from('logistics_bookings').insert(payload)
        if (!error) saved = true
      }
    } catch (e) {
      console.error(e)
    }
    if (!saved) {
      try {
        const existing = JSON.parse(localStorage.getItem('freshfarm_logistics_bookings') || '[]')
        existing.unshift(payload)
        localStorage.setItem('freshfarm_logistics_bookings', JSON.stringify(existing.slice(0, 50)))
        saved = true
      } catch {}
    }
    if (saved) {
      setTruckMsg(lang === 'te' ? 'ట్రక్ పూల్ బుక్ అయ్యింది!' : 'Truck pool booked!')
      await loadTruckPools()
    } else {
      setTruckMsg(lang === 'te' ? 'బుకింగ్ విఫలమైంది.' : 'Booking failed.')
    }
  }

  const handleGradePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    const r = new FileReader()
    r.onload = () => {
      setGradePhoto(r.result as string)
      // simulated grading
      const grades = ['Grade A', 'Grade B', 'Grade C']
      const g = grades[Math.floor(Math.random() * grades.length)]
      const price = (20 + Math.random() * 15).toFixed(0)
      setGradeResult(`${g} — suggested ₹${price}/kg`)
    }
    r.readAsDataURL(f)
  }

  const handleInsurancePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    const r = new FileReader()
    r.onload = () => {
      setInsurancePhoto(r.result as string)
      setInsuranceMsg(lang === 'te' ? 'క్లెయిమ్ సారాంశం సిద్ధం.' : 'Claim summary ready.')
    }
    r.readAsDataURL(f)
  }

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  const FeatureCard = ({
    icon: Icon,
    titleEn,
    titleTe,
    badge,
    badgeColor,
    onClick,
  }: {
    icon: any
    titleEn: string
    titleTe: string
    badge: string
    badgeColor: string
    onClick: () => void
  }) => (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start gap-2 rounded-2xl border border-[#e2ece6] bg-white p-4 text-left shadow-sm transition hover:shadow-md active:scale-[0.99]"
    >
      <div className="flex w-full items-center justify-between">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#1E6F3D]">
          <Icon className="h-5 w-5" />
        </span>
        <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${badgeColor}`}>{badge}</span>
      </div>
      <span className="block text-sm font-bold leading-tight text-gray-900" style={{ fontFamily: TELUGU_FONT }}>
        {lang === 'te' ? titleTe : titleEn}
      </span>
      <span className="block text-[10px] text-gray-500">{lang === 'te' ? titleEn : titleTe}</span>
    </button>
  )

  return (
    <div className="min-h-screen bg-[#ECFDF5] pb-28 text-gray-900" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#14532D] px-4 py-3 text-white shadow-md">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <Sprout className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight" style={{ fontFamily: TELUGU_FONT }}>FreshFarm AI</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-full border border-white/20 bg-white/10 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => changeLang('te')}
                aria-pressed={lang === 'te'}
                className={`rounded-full px-2.5 py-1 transition-colors ${lang === 'te' ? 'bg-white text-[#14532D]' : 'text-white/80'}`}
              >
                తెలుగు
              </button>
              <button
                type="button"
                onClick={() => changeLang('en')}
                aria-pressed={lang === 'en'}
                className={`rounded-full px-2.5 py-1 transition-colors ${lang === 'en' ? 'bg-white text-[#14532D]' : 'text-white/80'}`}
              >
                EN
              </button>
            </div>
            {/* Voice AI Copilot mic */}
            <button
              type="button"
              onClick={() => setSpeakOpen(true)}
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#1E6F3D] text-white shadow-[0_0_16px_rgba(30,111,61,0.7)] transition-transform active:scale-95"
              aria-label="Voice AI Copilot"
            >
              <Mic className="h-5 w-5" />
              <span className="absolute -right-0.5 -top-0.5 h-3 w-3 animate-ping rounded-full bg-amber-400" />
            </button>
            {isAuthenticated && user ? (
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white font-bold text-xs"
                aria-label="Profile"
              >
                {user.name?.charAt(0)?.toUpperCase() || 'U'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => router.push('/login')}
                className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#14532D]"
                aria-label="Login"
              >
                Login
              </button>
            )}
          </div>
        </div>
        <div className="mx-auto mt-2 flex w-full max-w-md items-center justify-between text-xs">
          <span className="font-medium opacity-90">{profile.name} · {profile.place}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">
            <Sprout className="h-3 w-3" /> Farmer
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md space-y-5 px-4 pt-4">
        {/* Hero satellite scan */}
        <section className="overflow-hidden rounded-2xl border border-[#e2ece6] bg-white shadow-sm">
          <div
            className="relative h-52 w-full bg-cover bg-center"
            style={{
              backgroundImage:
                'url(https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80)',
            }}
          >
            {/* reticles */}
            <div className="absolute left-[18%] top-[22%] h-14 w-14 rounded-lg border-2 border-[#1E6F3D] shadow-[0_0_12px_rgba(30,111,61,0.6)]" />
            <div className="absolute left-[52%] top-[40%] h-16 w-16 rounded-lg border-2 border-amber-500 shadow-[0_0_12px_rgba(217,119,6,0.5)]" />
            <div className="absolute right-[12%] top-[18%] h-12 w-12 rounded-lg border-2 border-[#1E6F3D] shadow-[0_0_12px_rgba(30,111,61,0.6)]" />
            {/* heatmap zones */}
            <div className="absolute bottom-0 left-0 h-16 w-full bg-gradient-to-t from-amber-500/20 to-transparent" />
            <div className="absolute left-[10%] top-[10%] h-20 w-20 rounded-full bg-emerald-500/20 blur-xl" />
            {/* stat pills */}
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-gray-800 shadow">
                {t('మట్టి తేమ (Soil Moisture)', 'మట్టి తేమ (Soil Moisture)')}: 68% • Optimal
              </span>
              <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-gray-800 shadow">
                {t('పొలం విస్తీర్ణం (Area)', 'పొలం విస్తీర్ణం (Area)')}: 12.4 Ac
              </span>
              <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-gray-800 shadow">
                {t('ఆరోగ్యం (Health)', 'ఆరోగ్యం (Health)')}: 94%
              </span>
              <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-white shadow">
                7-డే AI దిగుబడి అంచనా: +18%
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-sm font-extrabold text-gray-900" style={{ fontFamily: TELUGU_FONT }}>
                {t('ఉపగ్రహ పొలం స్కాన్', 'Satellite Farm Scan')}
              </p>
              <p className="text-[11px] text-gray-500">{temperature} • {condition}</p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/disease-scanner')}
              className="rounded-xl bg-[#1E6F3D] px-4 py-2 text-xs font-bold text-white shadow-sm"
            >
              {t('AI స్కాన్', 'AI Scan')}
            </button>
          </div>
        </section>

        {/* Mandi widget */}
        <MandiLiveWidget />

        {/* 12-module grid */}
        <section>
          <h2 className="mb-3 text-base font-extrabold tracking-tight text-gray-900" style={{ fontFamily: TELUGU_FONT }}>
            {t('ఫీచర్లు', 'Features')}
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            <FeatureCard
              icon={Gavel}
              titleEn="Live Video Auction"
              titleTe="లైవ్ వీడియో వేలం"
              badge="LIVE NOW"
              badgeColor="bg-red-100 text-red-700"
              onClick={() => setAuctionOpen(true)}
            />
            <FeatureCard
              icon={Beaker}
              titleEn="IoT Soil Sync"
              titleTe="స్మార్ట్ సెన్సార్ NPK"
              badge="Connected"
              badgeColor="bg-emerald-100 text-emerald-700"
              onClick={() => setNpkOpen(true)}
            />
            <FeatureCard
              icon={Plane}
              titleEn="AI Drone Dispatch"
              titleTe="డ్రోన్ స్ప్రే బుకింగ్"
              badge="Ready"
              badgeColor="bg-blue-100 text-blue-700"
              onClick={() => setDroneOpen(true)}
            />
            <FeatureCard
              icon={Truck}
              titleEn="Shared Truck Pool"
              titleTe="ఉచిత పూలింగ్ లారీ"
              badge="Save 40%"
              badgeColor="bg-teal-100 text-teal-700"
              onClick={() => setTruckOpen(true)}
            />
            <FeatureCard
              icon={Landmark}
              titleEn="Instant Escrow Pay"
              titleTe="తక్షణ UPI ఎస్క్రో"
              badge="Secured"
              badgeColor="bg-indigo-100 text-indigo-700"
              onClick={() => setEscrowOpen(true)}
            />
            <FeatureCard
              icon={TrendingUp}
              titleEn="Price Forecast"
              titleTe="మండి AI అంచనా"
              badge="Up +8%"
              badgeColor="bg-amber-100 text-amber-700"
              onClick={() => setMandiOpen(true)}
            />
            <FeatureCard
              icon={Camera}
              titleEn="Quality Grading"
              titleTe="AI ఆటో-గ్రేడింగ్"
              badge="Grade A/B/C"
              badgeColor="bg-violet-100 text-violet-700"
              onClick={() => setGradingOpen(true)}
            />
            <FeatureCard
              icon={Warehouse}
              titleEn="Cold Storage Finder"
              titleTe="కోల్డ్ స్టోరేజ్"
              badge="Space Open"
              badgeColor="bg-cyan-100 text-cyan-700"
              onClick={() => setColdOpen(true)}
            />
            <FeatureCard
              icon={Pill}
              titleEn="Smart Input Finder"
              titleTe="మందులు & ఎరువులు"
              badge="Best Price"
              badgeColor="bg-pink-100 text-pink-700"
              onClick={() => setInputsOpen(true)}
            />
            <FeatureCard
              icon={Wrench}
              titleEn="Machinery Renting"
              titleTe="యంత్రాల అద్దె"
              badge="Hourly"
              badgeColor="bg-orange-100 text-orange-700"
              onClick={() => setMachineryOpen(true)}
            />
            <FeatureCard
              icon={ShieldCheck}
              titleEn="1-Tap Crop Claim"
              titleTe="ఇన్సూరెన్స్ క్లెయిమ్"
              badge="Geo-Tagged"
              badgeColor="bg-lime-100 text-lime-700"
              onClick={() => setInsuranceOpen(true)}
            />
            <FeatureCard
              icon={Mic}
              titleEn="Speak to Sell"
              titleTe="మాట్లాడి అమ్మండి"
              badge="Voice AI"
              badgeColor="bg-emerald-100 text-emerald-700"
              onClick={() => setSpeakOpen(true)}
            />
          </div>
        </section>
      </main>

      <BottomNav
        tabs={[
          { key: 'home', label: t('హోమ్', 'Home'), icon: HomeIcon, active: true, onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
          { key: 'market', label: t('మార్కెట్', 'Market'), icon: Gavel, onClick: () => router.push('/mandi') },
          { key: 'orders', label: t('ఆర్డర్లు', 'Orders'), icon: Package, onClick: () => router.push('/orders') },
          { key: 'profile', label: t('నా ఖాతా', 'Profile'), icon: MoreHorizontal, onClick: () => setProfileOpen(true) },
        ]}
        center={{ label: t('AI స్కాన్', 'AI స్కాన్'), icon: ScanLine, onClick: () => router.push('/disease-scanner') }}
      />

      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />

      {/* Voice AI Copilot modal */}
      <Dialog open={voiceOpen} onOpenChange={setVoiceOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>Voice AI · Weather & Advisory</DialogTitle>
          </DialogHeader>
          <VoiceWeatherGuard />
        </DialogContent>
      </Dialog>

      {/* Camera / leaf */}
      <Dialog open={cameraOpen} onOpenChange={setCameraOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>AI Leaf Scan</DialogTitle>
          </DialogHeader>
          <LeafDiseaseDiagnostic />
        </DialogContent>
      </Dialog>

      {/* Live auction modal */}
      <Dialog open={auctionOpen} onOpenChange={setAuctionOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('లైవ్ వీడియో వేలం', 'Live Video Auction')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {loadingData && <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#1E6F3D]" />}
            {auctionLots.length === 0 && !loadingData && (
              <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-center">
                <p className="text-sm font-bold text-gray-700">{t('యాక్టివ్ లాట్‌లు లేవు', 'No active lots yet')}</p>
                <p className="mt-1 text-xs text-gray-500">{t('మొదటి పంట పెట్టండి', 'Create a harvest lot to start bidding')}</p>
              </div>
            )}
            {auctionLots.map((lot: any) => {
              const latestBid = auctionBids.find((b: any) => b.lot_id === lot.id)
              return (
                <div key={lot.id} className="rounded-xl border border-[#e2ece6] bg-[#ECFDF5] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-gray-900">{lot.crop_name || 'Lot'} · {lot.quantity_kg} kg</p>
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">LIVE</span>
                  </div>
                  <p className="text-xs text-gray-500">
                    {lot.farmer_name || 'Farmer'} · ₹{lot.price_per_kg}/kg · {lot.location || lot.district || ''}
                  </p>
                  {latestBid && (
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      {t('హైఎస్ట్ బిడ్', 'Highest bid')}: ₹{latestBid.bid_amount} · {latestBid.buyer_name || 'Buyer'}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => handlePlaceBid(lot)}
                    className="mt-2 rounded-lg bg-[#1E6F3D] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    {t('బిడ్', 'Bid')}
                  </button>
                </div>
              )
            })}
            <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-2">
              <p className="text-xs font-bold text-gray-700">{t('హార్వెస్ట్ లాట్ క్రియేట్', 'Create Harvest Lot')}</p>
              <div className="grid grid-cols-2 gap-2">
                <select className="rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" value={lotForm.crop} onChange={(e) => setLotForm({ ...lotForm, crop: e.target.value })}>
                  <option value="Tomato">Tomato</option>
                  <option value="Chilli">Chilli</option>
                </select>
                <input className="rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder="Qty kg" value={lotForm.qty} onChange={(e) => setLotForm({ ...lotForm, qty: e.target.value })} />
                <input className="rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder="Price/kg" value={lotForm.price} onChange={(e) => setLotForm({ ...lotForm, price: e.target.value })} />
                <input className="rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder="Location" value={lotForm.location} onChange={(e) => setLotForm({ ...lotForm, location: e.target.value })} />
              </div>
              <button
                type="button"
                disabled={creatingLot}
                onClick={handleCreateLot}
                className="w-full rounded-xl bg-[#1E6F3D] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                {creatingLot ? t('సేవ్ అవుతోంది...', 'Saving...') : t('వేలం కోసం పంట పెట్టండి', 'Create Harvest Lot / వేలం కోసం పంట పెట్టండి')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => { setAuctionOpen(false); router.push('/bids') }}
              className="w-full rounded-xl bg-[#1E6F3D] px-4 py-2 text-sm font-bold text-white"
            >
              {t('మరిన్ని', 'View all bids')}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* NPK modal */}
      <Dialog open={npkOpen} onOpenChange={setNpkOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('స్మార్ట్ సెన్సార్ NPK', 'IoT Soil Sync')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">{t('డెమో / సిమ్యులేటెడ్ సెన్సార్', 'Demo / Simulated Sensor')}</span>
              <span className="text-[10px] text-gray-500">{t('నిజ సెన్సార్ లేదు', 'No physical sensor paired')}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'n', label: 'Nitrogen (N)', unit: 'mg/kg' },
                { key: 'p', label: 'Phosphorus (P)', unit: 'mg/kg' },
                { key: 'k', label: 'Potassium (K)', unit: 'mg/kg' },
                { key: 'ph', label: 'pH', unit: '' },
                { key: 'moisture', label: t('తేమ', 'Moisture'), unit: '%' },
              ].map((r) => (
                <div key={r.key} className="rounded-xl border border-[#e2ece6] bg-[#ECFDF5] p-3">
                  <p className="text-[10px] font-bold uppercase text-gray-500">{r.label}</p>
                  <input
                    type="number"
                    step="any"
                    value={(soilValues as any)[r.key]}
                    onChange={(e) => setSoilValues((prev) => ({ ...prev, [r.key]: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1 text-sm"
                  />
                  {r.unit && <p className="text-[10px] text-gray-400">{r.unit}</p>}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                try { localStorage.setItem('freshfarm_soil_report', JSON.stringify(soilValues)) } catch {}
                setNpkOpen(false)
              }}
              className="w-full rounded-xl bg-[#1E6F3D] px-4 py-2 text-sm font-bold text-white"
            >
              {t('సేవ్ చేయండి', 'Save Soil Report')}
            </button>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <p className="font-bold">{t('AI సిఫార్సు', 'AI Recommendation')}</p>
              <p>
                {Number(soilValues.n) < 40
                  ? t('నత్రజని తక్కువ — యూరియా 25 kg/acre వేయండి.', 'Nitrogen low — apply Urea 25 kg/acre.')
                  : Number(soilValues.ph) < 6
                  ? t('మట్టి ఆమ్లం — సున్నం వేయండి.', 'Soil acidic — apply lime.')
                  : t('పోషకాలు సమతుల్యంగా ఉన్నాయి.', 'Nutrients balanced.')}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Drone modal */}
      <Dialog open={droneOpen} onOpenChange={setDroneOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('డ్రోన్ స్ప్రే బుకింగ్', 'AI Drone Dispatch')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <input className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder={t('ఎకరాలు', 'Acres')} value={droneForm.acres} onChange={(e) => setDroneForm({ ...droneForm, acres: e.target.value })} />
            <input className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder={t('పంట', 'Crop')} value={droneForm.crop} onChange={(e) => setDroneForm({ ...droneForm, crop: e.target.value })} />
            <input type="date" className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" value={droneForm.date} onChange={(e) => setDroneForm({ ...droneForm, date: e.target.value })} />
            <select className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" value={droneForm.subsidy} onChange={(e) => setDroneForm({ ...droneForm, subsidy: e.target.value })}>
              <option value="30">30% subsidy</option>
              <option value="50">50% subsidy</option>
            </select>
            <button type="button" onClick={handleDroneBook} className="w-full rounded-xl bg-[#1E6F3D] px-4 py-2 text-sm font-bold text-white">
              {t('బుక్ చేయండి', 'Book Drone')}
            </button>
            {droneMsg && <p className="text-xs font-medium text-[#1E6F3D]">{droneMsg}</p>}
          </div>
        </DialogContent>
      </Dialog>

      {/* Truck modal */}
      <Dialog open={truckOpen} onOpenChange={setTruckOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('ఉచిత పూలింగ్ లారీ', 'Shared Truck Pool')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <input className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder={t('వాల్యూమ్', 'Volume')} value={truckForm.volume} onChange={(e) => setTruckForm({ ...truckForm, volume: e.target.value })} />
            <select className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" value={truckForm.unit} onChange={(e) => setTruckForm({ ...truckForm, unit: e.target.value })}>
              <option value="quintal">Quintal</option>
              <option value="kg">Kg</option>
            </select>
            <input className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder={t('పికప్ గ్రామం', 'Pickup village')} value={truckForm.village} onChange={(e) => setTruckForm({ ...truckForm, village: e.target.value })} />
            <input className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder={t('డెస్టినేషన్ మండి', 'Destination mandi')} value={truckForm.mandi} onChange={(e) => setTruckForm({ ...truckForm, mandi: e.target.value })} />
            <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
              {t('పూలింగ్ ద్వారా 40% వరకు ఆదా', 'Save up to 40% by pooling')}
            </div>
            <button type="button" onClick={handleTruckBook} className="w-full rounded-xl bg-[#1E6F3D] px-4 py-2 text-sm font-bold text-white">
              {t('బుక్ చేయండి', 'Book Pooled Truck')}
            </button>
            {truckMsg && <p className="text-xs font-medium text-[#1E6F3D]">{truckMsg}</p>}
            <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>{truckPools.length === 1 ? '1 pool joined' : `${truckPools.length} pools joined`}</span>
                <button type="button" onClick={loadTruckPools} className="text-emerald-700 underline">Refresh</button>
              </div>
              {truckPools.length === 0 ? (
                <p className="text-center text-xs text-gray-500">{t('ట్రాన్స్‌పోర్ట్ పూల్స్ లేవు', 'No transport pools available right now.')}</p>
              ) : (
                truckPools.map((pool: any) => (
                  <div key={pool.id} className="rounded-xl border border-[#e2ece6] bg-[#ECFDF5] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-gray-900">{(pool.pickup_village || pool.from_location || '-') + ' -> ' + (pool.destination_mandi || pool.to_location || '-')}</p>
                      <Badge>{pool.status || 'booked'}</Badge>
                    </div>
                    <p className="text-xs text-gray-600">{t('పరిమాణం', 'Quantity')}: {pool.crop_volume ?? pool.quantity ?? 0} {String(pool.volume_unit || pool.unit || 'quintal').charAt(0).toUpperCase() + String(pool.volume_unit || pool.unit || 'quintal').slice(1)}</p>
                  </div>
                ))
              )}
            </div>
            <TransportPooling />
          </div>
        </DialogContent>
      </Dialog>

      {/* Escrow / orders modal */}
      <Dialog open={escrowOpen} onOpenChange={setEscrowOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('తక్షణ UPI ఎస్క్రో', 'Instant Escrow Pay')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {loadingData && <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#1E6F3D]" />}
            {orders.length === 0 && !loadingData && (
              <p className="text-center text-xs text-gray-500">{t('ఆర్డర్లు లేవు', 'No orders')}</p>
            )}
            {orders.map((o) => (
              <div key={o.id} className="rounded-xl border border-[#e2ece6] bg-[#ECFDF5] p-3">
                <p className="text-sm font-bold text-gray-900">{o.crop_name || 'Crop'}</p>
                <p className="text-xs text-gray-500">
                  ₹{o.total_amount} · {o.quantity_kg} kg · {o.status}
                </p>
                <span className="mt-1 inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                  {o.status === 'DELIVERED' ? 'Released' : 'Locked'}
                </span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Price forecast modal */}
      <Dialog open={mandiOpen} onOpenChange={setMandiOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('మండి AI అంచనా', 'Price Forecast')}</DialogTitle>
          </DialogHeader>
          <PriceForecastCard lang={lang === 'te' ? 'te' : 'en'} />
          {mandiRates.length > 0 && (
            <div className="mt-3 space-y-2">
              {mandiRates.slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#e2ece6] bg-[#ECFDF5] p-2 text-xs">
                  <span className="font-bold text-gray-900">{r.commodity} · {r.district}</span>
                  <span className="font-bold text-[#1E6F3D]">₹{r.modal_price}</span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Quality grading modal */}
      <Dialog open={gradingOpen} onOpenChange={setGradingOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('AI ఆటో-గ్రేడింగ్', 'Quality Grading')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#e2ece6] bg-[#ECFDF5] p-6">
              {gradePhoto ? (
                <img src={gradePhoto} alt="harvest" className="max-h-40 rounded-lg" />
              ) : (
                <>
                  <Camera className="h-8 w-8 text-[#1E6F3D]" />
                  <span className="mt-2 text-xs font-bold text-gray-600">{t('ఫొటో ఎంచుకోండి', 'Select photo')}</span>
                </>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={handleGradePhoto} />
            </label>
            {gradeResult && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
                {gradeResult}
              </div>
            )}
            {gradeResult && (
              <button
                type="button"
                onClick={() => {
                  saveHarvestLot('Tomato', '100', gradeResult.match(/\d+/)?.[0] || '25', 'Madanapalle')
                  setGradingOpen(false)
                }}
                className="w-full rounded-xl bg-[#1E6F3D] px-4 py-2 text-sm font-bold text-white"
              >
                {t('వేలంలో పెట్టండి', 'Add to Live Auction / వేలంలో పెట్టండి')}
              </button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Cold storage modal */}
      <Dialog open={coldOpen} onOpenChange={setColdOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('కోల్డ్ స్టోరేజ్', 'Cold Storage Finder')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {[
              { name: 'Madanapalle Cold Hub', cap: '120 q available', rent: '₹8/q/day' },
              { name: 'Chittoor Agri Store', cap: '45 q available', rent: '₹10/q/day' },
              { name: 'Anantapur Cold Chain', cap: '200 q available', rent: '₹7/q/day' },
            ].map((c) => (
              <div key={c.name} className="flex items-center justify-between rounded-xl border border-[#e2ece6] bg-[#ECFDF5] p-3">
                <div>
                  <p className="text-sm font-bold text-gray-900">{c.name}</p>
                  <p className="text-xs text-gray-500">{c.cap} · {c.rent}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setColdMsg(`${c.name} ${t('రిజర్వ్ అయ్యింది', 'reserved')}`)}
                  className="rounded-lg bg-[#1E6F3D] px-3 py-1.5 text-xs font-bold text-white"
                >
                  {t('రిజర్వ్', 'Reserve')}
                </button>
              </div>
            ))}
            {coldMsg && <p className="text-xs font-medium text-[#1E6F3D]">{coldMsg}</p>}
          </div>
        </DialogContent>
      </Dialog>

      {/* Smart inputs modal */}
      <Dialog open={inputsOpen} onOpenChange={setInputsOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('మందులు & ఎరువులు', 'Smart Input Finder')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <p className="font-bold">{t('సిఫార్సు', 'Recommendation')}</p>
              <p>{t('టమేటా మచ్చల కోసం: మాంకోజెబ్ 2g/L పిచికారీ', 'For tomato blight: Mancozeb 2g/L spray')}</p>
            </div>
            {[
              { shop: 'Rama Agro Store', price: '₹420/kg' },
              { shop: 'Sri Lakshmi Inputs', price: '₹395/kg' },
              { shop: 'Farmers Hub', price: '₹410/kg' },
            ].map((s) => (
              <div key={s.shop} className="flex items-center justify-between rounded-xl border border-[#e2ece6] bg-[#ECFDF5] p-3">
                <p className="text-sm font-bold text-gray-900">{s.shop}</p>
                <p className="text-sm font-extrabold text-[#1E6F3D]">{s.price}</p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Machinery modal */}
      <Dialog open={machineryOpen} onOpenChange={setMachineryOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('యంత్రాల అద్దె', 'Machinery Renting')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {[
              { name: 'Tractor (45 HP)', rate: '₹800/hr' },
              { name: 'Rotavator', rate: '₹600/hr' },
              { name: 'Harvester', rate: '₹1200/hr' },
            ].map((m) => (
              <div key={m.name} className="flex items-center justify-between rounded-xl border border-[#e2ece6] bg-[#ECFDF5] p-3">
                <p className="text-sm font-bold text-gray-900">{m.name}</p>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-extrabold text-[#1E6F3D]">{m.rate}</p>
                  <button
                    type="button"
                    onClick={() => setMachineryMsg(`${m.name} ${t('బుక్ అయ్యింది', 'booked')}`)}
                    className="rounded-lg bg-[#1E6F3D] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    {t('బుక్', 'Book')}
                  </button>
                </div>
              </div>
            ))}
            {machineryMsg && <p className="text-xs font-medium text-[#1E6F3D]">{machineryMsg}</p>}
          </div>
        </DialogContent>
      </Dialog>

      {/* Insurance modal */}
      <Dialog open={insuranceOpen} onOpenChange={setInsuranceOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('ఇన్సూరెన్స్ క్లెయిమ్', '1-Tap Crop Claim')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#e2ece6] bg-[#ECFDF5] p-6">
              {insurancePhoto ? (
                <img src={insurancePhoto} alt="damage" className="max-h-40 rounded-lg" />
              ) : (
                <>
                  <Camera className="h-8 w-8 text-[#1E6F3D]" />
                  <span className="mt-2 text-xs font-bold text-gray-600">{t('డ్యామేజ్ ఫొటో', 'Damage photo')}</span>
                </>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={handleInsurancePhoto} />
            </label>
            <div className="rounded-xl border border-[#e2ece6] bg-white p-3 text-xs text-gray-700">
              <p><span className="font-bold">GPS:</span> 13.5503, 78.5029 (Madanapalle)</p>
              <p><span className="font-bold">Time:</span> {new Date().toLocaleString()}</p>
            </div>
            {insuranceMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                {insuranceMsg}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Speak to Sell modal */}
      <Dialog open={speakOpen} onOpenChange={setSpeakOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>{t('మాట్లాడి అమ్మండి', 'Speak to Sell')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startListening}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white ${
                  listening ? 'bg-red-500' : 'bg-[#1E6F3D]'
                }`}
              >
                <Mic className="h-5 w-5" />
                {listening ? t('వింటోంది...', 'Listening...') : t('మాట్లాడండి', 'Speak now')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setVoiceText('')
                  setParsed({ crop: '', qty: '', price: '', location: user?.address || profile.place || '' })
                }}
                className="rounded-xl border border-[#e2ece6] bg-white px-4 py-3 text-sm font-bold text-gray-700"
              >
                Clear / మళ్ళీ చెప్పండి
              </button>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-gray-600">{t('మాట్లాడిన వాక్యం', 'Transcript preview')}</p>
              <textarea
                className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm"
                rows={3}
                value={voiceText}
                onChange={(e) => { setVoiceText(e.target.value); parseVoice(e.target.value) }}
                placeholder={t('ఉదా: 500 kg మదనపల్లె టమోటా 25 రూపాయలు', 'e.g. 500 kg Madanapalle tomato 25 rupees')}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-600">Crop / పంట పేరు</label>
                <input className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder="Enter crop name / పంట పేరు" value={parsed.crop} onChange={(e) => setParsed({ ...parsed, crop: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-600">Quantity (kg) / పరిమాణం (కేజీలు)</label>
                <input className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder="e.g. 100" value={parsed.qty} onChange={(e) => setParsed({ ...parsed, qty: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-600">Price per kg (₹) / ధర (కేజీకి ₹)</label>
                <input className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder="e.g. 25" value={parsed.price} onChange={(e) => setParsed({ ...parsed, price: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-600">Location / ప్రాంతం</label>
                <div className="flex gap-1">
                  <input className="w-full rounded-xl border border-[#e2ece6] px-3 py-2 text-sm" placeholder="Enter village / mandi" value={parsed.location} onChange={(e) => setParsed({ ...parsed, location: e.target.value })} />
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof navigator !== 'undefined' && navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          (pos) => {
                            const { latitude, longitude } = pos.coords
                            setParsed((prev) => ({ ...prev, location: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}` }))
                          },
                          () => {},
                        )
                      }
                    }}
                    className="rounded-xl border border-[#e2ece6] bg-white px-2 text-xs font-bold text-gray-700"
                    title="Use GPS"
                  >
                    GPS
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={saving || !parsed.crop}
              onClick={() => saveHarvestLot(parsed.crop, parsed.qty, parsed.price, parsed.location)}
              className="w-full rounded-xl bg-[#14532D] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              {saving ? t('సేవ్ అవుతోంది...', 'Saving...') : t('ప్రచురించండి', 'Publish listing')}
            </button>
            {savedMsg && <p className="text-xs font-medium text-[#1E6F3D]">{savedMsg}</p>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}