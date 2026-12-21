'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Leaf,
  Mic,
  ScanLine,
  Home as HomeIcon,
  ShoppingBag,
  User,
  RefreshCw,
  Sparkles,
  Droplets,
  Sprout,
  Rocket,
  ChevronRight,
  CloudSun,
  Truck,
  FlaskConical,
  Gavel,
  Stethoscope,
  PlayCircle,
  FileText,
  ShieldCheck,
  Landmark,
  Coins,
} from 'lucide-react'
import RoleAvatar from '@/components/common/RoleAvatar'
import ProfileDialog from '@/components/home/ProfileDialog'
import { useAuthStore } from '@/stores/auth-store'
import { useActiveProfileDetails } from '@/stores/useProfileStore'
import SpeakToSellModal from '@/components/SpeakToSellModal'
import ChatDrawer from '@/components/ChatDrawer'
import { fetchOrdersForFarmer, type RemoteOrder } from '@/lib/orders'

type CropData = {
  id: string
  en: string
  te: string
  price: number
  tomorrow: number
}

export default function FarmerView() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const profile = useActiveProfileDetails()
  const [lang, setLang] = useState<'en' | 'te'>('en')
  const [profileOpen, setProfileOpen] = useState(false)
  const [sellOpen, setSellOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatId, setChatId] = useState('order')
  const [chatTitle, setChatTitle] = useState('Chat with Buyer')
  const [selectedCropId, setSelectedCropId] = useState('Tomato')
  const [unit, setUnit] = useState('10kg')
  const [mandiModal, setMandiModal] = useState<number | null>(null)
  const [mandiForecast, setMandiForecast] = useState<{ expectedPerKg?: string } | null>(null)
  const [lastVoicePost, setLastVoicePost] = useState('')

  const crops: CropData[] = [
    { id: 'Tomato', en: 'Tomato', te: 'టమోటా', price: 24.41, tomorrow: 25.1 },
    { id: 'Onion', en: 'Onion', te: 'ఉల్లి', price: 32.5, tomorrow: 33.8 },
    { id: 'Chilli', en: 'Chilli', te: 'మిర్చి', price: 180.0, tomorrow: 185.5 },
    { id: 'Paddy', en: 'Paddy', te: 'వరి', price: 21.0, tomorrow: 21.8 },
  ]

  const selectedCrop = crops.find((c) => c.id === selectedCropId) || crops[0]
  useEffect(() => {
    let active = true
    fetch(`/api/mandi?commodity=${encodeURIComponent(selectedCrop.id)}&state=Andhra%20Pradesh`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (!active) return
        const rec = Array.isArray(data?.records) && data.records.length > 0 ? data.records[0] : null
        setMandiModal(rec ? Number(rec.modal_price) : null)
        setMandiForecast(data?.forecast ?? null)
      })
      .catch(() => {
        if (active) {
          setMandiModal(null)
          setMandiForecast(null)
        }
      })
    return () => {
      active = false
    }
  }, [selectedCrop.id])
  const pricePerKg = mandiModal != null ? mandiModal / 100 : selectedCrop.price
  const tomorrowPerKg = mandiForecast?.expectedPerKg
    ? Number(String(mandiForecast.expectedPerKg).replace(/[^0-9.]/g, '')) || selectedCrop.tomorrow
    : selectedCrop.tomorrow
  const percent = (((tomorrowPerKg - pricePerKg) / pricePerKg) * 100).toFixed(1)

  const services = [
    { icon: Stethoscope, title: 'Crop Doctor', te: 'పంట డాక్టర్', sub: 'Leaf scan & advice', href: '/disease-scanner' },
    { icon: Truck, title: 'Truck Pooling', te: 'వాహనం షేరింగ్', sub: 'Shared transport to Mandi', href: '/trucks' },
    { icon: Gavel, title: 'Live Auction', te: 'లైవ్ వీడియో వేలం', sub: 'Show produce live to buyers', href: '/auction' },
    { icon: CloudSun, title: 'Weather & Soil', te: 'వాతావరణం & మట్టి', sub: 'Rain risk & N-P-K health', href: '/weather' },
    { icon: Landmark, title: 'Govt Schemes', te: 'ప్రభుత్వ పథకాలు', sub: 'PM-Kisan & subsidies', href: '/schemes' },
    { icon: ShoppingBag, title: 'Input Stores', te: 'ఎరువులు & విత్తనాలు', sub: 'Seeds & fertilizer prices', href: '/products' },
    { icon: ShieldCheck, title: 'Verify Products', te: 'నకిలీ తనిఖీ', sub: 'Barcode scan shield', href: '/verify-products' },
    { icon: FileText, title: 'Expert Articles', te: 'నిపుణుల సలహా', sub: 'Farming guides & tips', href: '/articles' },
    { icon: PlayCircle, title: 'Farming Videos', te: 'మీ కోసం వీడియోలు', sub: 'Farming videos & reels', href: '/videos' },
  ]

  const [recentOrders, setRecentOrders] = useState<RemoteOrder[]>([])
  useEffect(() => {
    if (!user?.id) return
    let active = true
    fetchOrdersForFarmer(user.id)
      .then((list) => {
        if (active) setRecentOrders(list.slice(0, 5))
      })
      .catch((err) => console.error('farmer orders load error:', err))
    return () => {
      active = false
    }
  }, [user?.id])

  const orders = recentOrders.map((o) => {
    const status = String(o.status || '')
    const badge =
      status === 'DELIVERED'
        ? 'bg-emerald-500/20 text-emerald-300'
        : status === 'DISPATCHED'
        ? 'bg-amber-500/20 text-amber-300'
        : 'bg-cyan-500/20 text-cyan-300'
    return {
      id: `#${o.id}`,
      crop: `${o.items?.[0]?.quantity ?? 0} kg ${o.cropName || 'Crop'}`,
      route: o.deliveryAddressText || '',
      buyer: `Buyer: ${o.buyerName || 'Buyer'}`,
      status: status || 'PENDING',
      amount: `₹${Number(o.totalAmount || 0).toLocaleString('en-IN')}`,
      badge,
    }
  })

  useEffect(() => {
    try {
      const raw = localStorage.getItem('freshfarm-listings')
      const list = raw ? JSON.parse(raw) : []
      if (list[0]) {
        const l = list[0]
        setLastVoicePost(`${l.quantity} ${String(l.crop).split('/')[0].trim()} • ${String(l.location).split(',')[0]} • ${l.price}`)
      }
    } catch {
      // Ignore.
    }
  }, [])

  const glass = 'rounded-2xl border border-emerald-400/20 bg-white/5 backdrop-blur-xl'

  return (
    <div className="min-h-screen w-full max-w-md mx-auto overflow-x-hidden bg-gradient-to-b from-[#040B1A] via-[#06142E] to-[#091C36] text-white antialiased pb-24">
      <header className="sticky top-0 z-30 border-b border-emerald-500/10 bg-[#040B1A]/70 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 shadow-[0_0_12px_rgba(0,255,136,0.35)]">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-wide">FreshFarm AI ✨</p>
              <p className="text-[9px] font-bold tracking-[0.15em] text-cyan-300">Farmer Portal • రైతు పోర్టల్</p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-0.5 text-[10px] font-bold">
            <button type="button" onClick={() => setLang('te')} className={`rounded-full px-2 py-1 ${lang === 'te' ? 'bg-emerald-500 text-black' : 'text-white/70'}`}>తెలుగు</button>
            <span className="text-white/40">⇄</span>
            <button type="button" onClick={() => setLang('en')} className={`rounded-full px-2 py-1 ${lang === 'en' ? 'bg-emerald-500 text-black' : 'text-white/70'}`}>EN</button>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/profile" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-emerald-400/30 bg-white/5 text-xs font-bold">
                {user?.name?.charAt(0)?.toUpperCase() || 'R'}
              </div>
              <div className="text-left">
                <p className="text-[10px] font-bold leading-tight">Ramaiah (రామయ్య)</p>
                <p className="text-[9px] text-white/60 leading-tight">Madanapalle, AP</p>
              </div>
            </Link>
            <Link href="/profile" className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-1 text-[10px] font-bold text-amber-300">
              🪙 280 Coins
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md space-y-5 px-4 pt-4">
        <section className={`${glass} border-emerald-400/30 p-4 shadow-[0_0_30px_rgba(0,255,136,0.12)]`}>
          <div className="mb-2 text-center">
            <h2 className="text-sm font-extrabold text-emerald-300">Quick Sell with AI (మాటలతో పంట అమ్మకం)</h2>
            <p className="mt-1 text-[11px] text-white/60">"50 కేజీల టమోటా, మా ఊరు కొత్తపల్లి..." అని చెప్పండి</p>
          </div>
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => setSellOpen(true)}
              className="relative flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500 text-black shadow-[0_0_28px_rgba(0,255,136,0.6)]"
            >
              <Mic className="h-9 w-9" />
            </button>
            <p className="mt-3 text-xs font-extrabold text-emerald-200">మాట్లాడండి / TAP TO SPEAK</p>
            <div className="mt-2 flex items-end gap-1">
              {[4, 7, 10, 6, 8, 5, 9].map((h, i) => (
                <span key={i} className="w-1 rounded-full bg-emerald-400/70 animate-pulse" style={{ height: `${h * 2}px`, animationDelay: `${i * 0.1}s` }} />
              ))}
            </div>
            <p className="mt-2 text-[10px] text-white/60">🤖 Auto-detects: Crop, Quantity, Price, Location</p>
          </div>
          {lastVoicePost && (
            <div className="mt-3 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1.5 text-center text-[10px] font-bold text-emerald-200">
              Last Voice Post: {lastVoicePost}
            </div>
          )}
        </section>

        <section className={`${glass} p-4`}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-emerald-300">Live Mandi Rates & AI Forecast • APMC Live Price</h2>
              <p className="text-[10px] text-white/60">మండి ధరలు & AI అంచనా</p>
            </div>
            <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> LIVE
            </span>
          </div>

          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {crops.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCropId(c.id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition ${selectedCropId === c.id ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_12px_rgba(0,255,136,0.35)]' : 'border-white/10 bg-white/5 text-white/70'}`}
              >
                {c.en} / {c.te}
              </button>
            ))}
          </div>

          <div className="mb-3 flex gap-2">
            <button type="button" onClick={() => setUnit('1kg')} className={`flex-1 rounded-xl border px-2 py-2 text-[10px] font-extrabold transition ${unit === '1kg' ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : 'border-white/10 bg-white/5 text-white/70'}`}>
              ⚖️ 1 kg: ₹{pricePerKg.toFixed(2)}
            </button>
            <button type="button" onClick={() => setUnit('10kg')} className={`flex-1 rounded-xl border px-2 py-2 text-[10px] font-extrabold transition ${unit === '10kg' ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : 'border-white/10 bg-white/5 text-white/70'}`}>
              📦 10 kg: ₹{(pricePerKg * 10).toFixed(2)}
            </button>
            <button type="button" onClick={() => setUnit('1q')} className={`flex-1 rounded-xl border px-2 py-2 text-[10px] font-extrabold transition ${unit === '1q' ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : 'border-white/10 bg-white/5 text-white/70'}`}>
              🌾 1 Quintal (100 kg): ₹{(pricePerKg * 100).toLocaleString('en-IN')}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-3">
              <p className="text-[9px] font-bold text-cyan-300">TODAY (నేడు)</p>
              <p className="mt-1 text-lg font-extrabold">₹{pricePerKg.toFixed(2)} / kg</p>
              <p className="text-[9px] text-white/60">Min: ₹{(pricePerKg - 2).toFixed(2)} • Max: ₹{(pricePerKg + 1.5).toFixed(2)}</p>
              <p className="text-[9px] text-white/50">APMC: Madanapalle</p>
              <div className="mt-2 h-8 rounded bg-gradient-to-r from-emerald-500/20 to-emerald-500/60" />
            </div>
            <div className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-3">
              <p className="text-[9px] font-bold text-amber-300">TOMORROW AI (రేపటి అంచనా)</p>
              <p className="mt-1 text-lg font-extrabold text-amber-300">₹{tomorrowPerKg.toFixed(2)} / kg</p>
              <span className="inline-block rounded-full bg-amber-500/20 px-2 py-0.5 text-[9px] font-bold text-amber-300">+{percent}% Expected ↗ • 97% Confidence</span>
              <div className="mt-2 h-8 rounded bg-gradient-to-r from-amber-500/20 to-amber-500/60" />
            </div>
          </div>

          <Link href="/mandi" className="mt-3 flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-bold text-emerald-300">
            View All 18 Mandis / అన్ని మండీల ధరలు →
          </Link>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-extrabold text-white/90">Pro Farmer Services / మన రైతు సేవలు</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {services.map((s) => {
              const Icon = s.icon
              return (
                <Link key={s.title} href={s.href} className="rounded-2xl border border-white/10 bg-white/5 p-2.5 text-center backdrop-blur-xl transition hover:bg-white/10">
                  <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <p className="mt-1 text-[10px] font-extrabold leading-tight">{s.title}</p>
                  <p className="text-[8px] leading-tight text-white/50">{s.te}</p>
                  <p className="mt-0.5 text-[8px] leading-tight text-white/40">{s.sub}</p>
                </Link>
              )
            })}
          </div>
        </section>

        <section className={`${glass} p-4`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-emerald-300">Active Mandi Orders / నా ఆర్డర్లు & అమ్మకాలు</h2>
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-bold text-emerald-300">3 Active Orders</span>
          </div>
          <div className="space-y-2">
            {orders.map((o) => (
              <div key={o.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-xl">🍅</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-extrabold truncate">{o.id} • {o.crop}</p>
                  <p className="text-[9px] text-white/60 truncate">{o.route} • {o.buyer}</p>
                </div>
                <div className="text-right">
                  <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${o.badge}`}>{o.status}</span>
                  <p className="mt-1 text-xs font-extrabold">{o.amount}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setChatId(o.id)
                      setChatTitle('Chat with Buyer')
                      setChatOpen(true)
                    }}
                    className="mt-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-bold text-emerald-300"
                  >
                    Chat
                  </button>
                </div>
              </div>
            ))}
          </div>
          <Link href="/orders" className="mt-3 flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-bold text-emerald-300">
            View Order History & Receipts / అన్ని ఆర్డర్లు & రశీదులు →
          </Link>
        </section>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-emerald-500/20 bg-[#06142E]/95 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-md items-end justify-around gap-1 px-2 py-1.5">
          <Link href="/" className="flex flex-col items-center gap-0.5 text-emerald-400">
            <HomeIcon className="h-5 w-5" />
            <span className="text-[9px] font-bold">Home / ఇల్లు</span>
          </Link>
          <Link href="/mandi" className="flex flex-col items-center gap-0.5 text-white/70">
            <ShoppingBag className="h-5 w-5" />
            <span className="text-[9px] font-bold">Mandi / మండి</span>
          </Link>
          <Link href="/disease-scanner" className="relative -mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-black shadow-[0_0_24px_rgba(0,255,136,0.6)]">
            <ScanLine className="h-5 w-5" />
            <span className="absolute -bottom-4 text-[8px] font-bold text-white/70">AI Scan</span>
          </Link>
          <Link href="/orders" className="flex flex-col items-center gap-0.5 text-white/70">
            <ShoppingBag className="h-5 w-5" />
            <span className="text-[9px] font-bold">Orders / ఆర్డర్లు</span>
          </Link>
          <Link href="/profile" className="flex flex-col items-center gap-0.5 text-white/70">
            <User className="h-5 w-5" />
            <span className="text-[9px] font-bold">Profile / ప్రొఫైల్</span>
          </Link>
        </div>
      </nav>

      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />

      <SpeakToSellModal
        open={sellOpen}
        onClose={() => setSellOpen(false)}
        onSaved={(l) => setLastVoicePost(`${l.quantity} ${String(l.crop).split('/')[0].trim()} • ${String(l.location).split(',')[0]} • ${l.price}`)}
      />
      <ChatDrawer open={chatOpen} onClose={() => setChatOpen(false)} chatId={chatId} title={chatTitle} />
    </div>
  )
}