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
  Bot,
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import RoleAvatar from '@/components/common/RoleAvatar'
import ProfileDialog from '@/components/home/ProfileDialog'
import { useAuthStore } from '@/stores/auth-store'
import { useActiveProfileDetails } from '@/stores/useProfileStore'
import VoiceWeatherGuard from '@/components/modules/VoiceWeatherGuard'
import SpeakToSellModal from '@/components/SpeakToSellModal'

export default function FarmerView() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const profile = useActiveProfileDetails()
  const [lang, setLang] = useState<'en' | 'te'>('en')
  const [profileOpen, setProfileOpen] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [sellOpen, setSellOpen] = useState(false)
  const [selectedCrop, setSelectedCrop] = useState('Tomato')
  const [unit, setUnit] = useState('10kg')
  const [lastVoicePost, setLastVoicePost] = useState('')

  const crops = [
    { id: 'Tomato', en: 'Tomato', te: 'టమోటా' },
    { id: 'Onion', en: 'Onion', te: 'ఉల్లి' },
    { id: 'Chilli', en: 'Chilli', te: 'మిర్చి' },
    { id: 'Paddy', en: 'Paddy', te: 'వరి' },
  ]

  const units = [
    { id: '1kg', label: '⚖️ 1 kg: ₹15' },
    { id: '10kg', label: '📦 10 kg: ₹150' },
    { id: '1q', label: '🌾 1 Quintal (100 kg): ₹1,500' },
  ]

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

  const orders = [
    { id: '#FF-8902', crop: '500 kg Nati Tomato', route: 'Madanapalle → Bangalore', buyer: 'Buyer: FreshMart', status: 'In Transit', amount: '₹11,500', badge: 'bg-amber-500/20 text-amber-300' },
    { id: '#FF-8910', crop: '200 kg Onion', route: 'Madanapalle → Hyderabad', buyer: 'Buyer: VeggieHub', status: 'Delivered & Paid', amount: '₹18,000', badge: 'bg-emerald-500/20 text-emerald-300' },
  ]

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
      {/* Header */}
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
        {/* Hero Quick Sell */}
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
              <span className="absolute -bottom-1 rounded-full bg-black/70 px-2 py-0.5 text-[8px] font-extrabold text-emerald-300">🎙️ TAP TO SPEAK</span>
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

        {/* Live Mandi Rates */}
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
                onClick={() => setSelectedCrop(c.id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition ${selectedCrop === c.id ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_12px_rgba(0,255,136,0.35)]' : 'border-white/10 bg-white/5 text-white/70'}`}
              >
                {c.en} / {c.te}
              </button>
            ))}
          </div>

          <div className="mb-3 flex gap-2">
            {units.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setUnit(u.id)}
                className={`flex-1 rounded-xl border px-2 py-2 text-[10px] font-extrabold transition ${unit === u.id ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : 'border-white/10 bg-white/5 text-white/70'}`}
              >
                {u.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-3">
              <p className="text-[9px] font-bold text-cyan-300">TODAY (నేడు)</p>
              <p className="mt-1 text-lg font-extrabold">₹24.41 / kg</p>
              <p className="text-[9px] text-white/60">Min: ₹22.50 • Max: ₹26.00</p>
              <p className="text-[9px] text-white/50">APMC: Madanapalle</p>
              <div className="mt-2 h-8 rounded bg-gradient-to-r from-emerald-500/20 to-emerald-500/60" />
            </div>
            <div className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-3">
              <p className="text-[9px] font-bold text-amber-300">TOMORROW AI (రేపటి అంచనా)</p>
              <p className="mt-1 text-lg font-extrabold text-amber-300">₹25.10 / kg</p>
              <span className="inline-block rounded-full bg-amber-500/20 px-2 py-0.5 text-[9px] font-bold text-amber-300">+5.3% Expected ↗ • 97% Confidence</span>
              <div className="mt-2 h-8 rounded bg-gradient-to-r from-amber-500/20 to-amber-500/60" />
            </div>
          </div>

          <Link href="/mandi" className="mt-3 flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-bold text-emerald-300">
            View All 18 Mandis / అన్ని మండీల ధరలు →
          </Link>
        </section>

        {/* Pro Farmer Services */}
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

        {/* Active Mandi Orders */}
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
                </div>
              </div>
            ))}
          </div>
          <Link href="/orders" className="mt-3 flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-bold text-emerald-300">
            View Order History & Receipts / అన్ని ఆర్డర్లు & రశీదులు →
          </Link>
        </section>
      </main>

      {/* Single floating AI Assistant */}
      <button
        type="button"
        onClick={() => setAssistantOpen(true)}
        className="fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-xs font-extrabold text-black shadow-[0_0_24px_rgba(0,255,136,0.6)]"
      >
        <Bot className="h-4 w-4" /> AI Assistant
      </button>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-emerald-500/20 bg-[#06142E]/95 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-md items-end justify-around px-2 py-2">
          <Link href="/" className="flex flex-col items-center gap-0.5 text-emerald-400">
            <HomeIcon className="h-5 w-5" />
            <span className="text-[9px] font-bold">Home / ఇల్లు</span>
          </Link>
          <Link href="/mandi" className="flex flex-col items-center gap-0.5 text-white/70">
            <ShoppingBag className="h-5 w-5" />
            <span className="text-[9px] font-bold">Mandi / మండి</span>
          </Link>
          <Link href="/disease-scanner" className="relative -mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-black shadow-[0_0_24px_rgba(0,255,136,0.6)]">
            <ScanLine className="h-6 w-6" />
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

      <Dialog open={assistantOpen} onOpenChange={setAssistantOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle>AI Assistant / AI సహాయకుడు</DialogTitle>
          </DialogHeader>
          <VoiceWeatherGuard />
        </DialogContent>
      </Dialog>

      <SpeakToSellModal
        open={sellOpen}
        onClose={() => setSellOpen(false)}
        onSaved={(l) => setLastVoicePost(`${l.quantity} ${String(l.crop).split('/')[0].trim()} • ${String(l.location).split(',')[0]} • ${l.price}`)}
      />
    </div>
  )
}