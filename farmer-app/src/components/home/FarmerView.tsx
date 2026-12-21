'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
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
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import RoleAvatar from '@/components/common/RoleAvatar'
import ProfileDialog from '@/components/home/ProfileDialog'
import { useAuthStore } from '@/stores/auth-store'
import { useActiveProfileDetails } from '@/stores/useProfileStore'
import VoiceWeatherGuard from '@/components/modules/VoiceWeatherGuard'

const TELUGU_FONT = 'var(--font-noto-telugu), var(--font-inter), sans-serif'

export default function FarmerView() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const profile = useActiveProfileDetails()
  const [lang, setLang] = useState<'en' | 'te'>('en')
  const [profileOpen, setProfileOpen] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [selectedCrop, setSelectedCrop] = useState('Onion')

  const crops = [
    { id: 'Tomato', en: 'Tomato', te: 'టమోటా' },
    { id: 'Onion', en: 'Onion', te: 'ఉల్లి' },
    { id: 'Chilli', en: 'Chilli', te: 'మిర్చి' },
    { id: 'Ginger', en: 'Ginger', te: 'అల్లం' },
    { id: 'Jowar', en: 'Jowar', te: 'జొన్న' },
  ]

  const glass = 'rounded-2xl border border-emerald-400/20 bg-white/5 backdrop-blur-xl shadow-[0_0_30px_rgba(0,255,136,0.08)]'

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#040B1A] via-[#06142E] to-[#091C36] text-white antialiased pb-28" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-emerald-500/10 bg-[#040B1A]/70 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 shadow-[0_0_12px_rgba(0,255,136,0.35)]">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-widest">FRESHFARM AI</p>
              <p className="text-[9px] font-bold tracking-[0.2em] text-cyan-300">QUANTUM AGRI ENGINE</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-300">
              🟢 AI ENGINE LIVE • 5G CONNECTED
            </span>
            <div className="flex rounded-full border border-white/10 bg-white/5 p-0.5 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setLang('te')}
                className={`rounded-full px-2 py-1 ${lang === 'te' ? 'bg-emerald-500 text-black' : 'text-white/70'}`}
              >
                తెలుగు
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-full px-2 py-1 ${lang === 'en' ? 'bg-emerald-500 text-black' : 'text-white/70'}`}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 shadow-[0_0_12px_rgba(0,255,136,0.4)]"
              aria-label="Voice"
            >
              <Mic className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-emerald-400/30 bg-white/5 text-xs font-bold"
              aria-label="Profile"
            >
              {user?.name?.charAt(0)?.toUpperCase() || 'A'}
            </button>
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-md items-center justify-between px-4 pb-2 text-[10px] text-white/70">
          <span>{profile.name || 'Ramaiah'} • {profile.place || 'Madanapalle Zone'} • Tier-1 Farmer</span>
        </div>
        <div className="mx-auto w-full max-w-md px-4 pb-3">
          <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/5 px-3 py-2 text-[10px] font-bold text-cyan-200">
            🛰️ AP-SENTINEL-4 SATELLITE OVERHEAD • ☀️ 19°C • Clear Sky
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md space-y-5 px-4 pt-4">
        {/* Section 1 */}
        <section className={`${glass} p-4`}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-emerald-300">శాటిలైట్ పొలం స్కాన్</h2>
              <p className="text-[10px] text-white/60">Hyper-Spectral Farm Scanner</p>
            </div>
            <span className="text-[9px] font-bold text-cyan-300">MULTI-SPECTRAL SCAN • AUTO-SCAN ACTIVE</span>
          </div>
          <div className="relative h-44 overflow-hidden rounded-xl border border-emerald-400/20 bg-gradient-to-br from-[#0a1f12] to-[#06142e]">
            <div className="absolute inset-0 opacity-40" style={{ backgroundImage: 'linear-gradient(rgba(0,255,136,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,136,0.15) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-24 w-40 rounded-lg border border-emerald-400/40 shadow-[0_0_20px_rgba(0,255,136,0.25)]" />
            </div>
            <div className="absolute left-3 top-3 h-8 w-8 rounded-md border-l-2 border-t-2 border-emerald-400" />
            <div className="absolute right-3 top-3 h-8 w-8 rounded-md border-r-2 border-t-2 border-emerald-400" />
            <div className="absolute bottom-3 left-3 h-8 w-8 rounded-md border-b-2 border-l-2 border-emerald-400" />
            <div className="absolute bottom-3 right-3 h-8 w-8 rounded-md border-b-2 border-r-2 border-emerald-400" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              { icon: Droplets, label: 'SOIL MOISTURE', value: '68% • OPTIMAL', sub: 'మట్టి తేమ' },
              { icon: Sprout, label: 'SURVEYED', value: '12.4 Ac', sub: 'పొలం విస్తీర్ణం' },
              { icon: Leaf, label: 'BIOMASS HEALTH', value: '94% • PEAK VIGOR', sub: 'పంట ఆరోగ్యం' },
              { icon: Rocket, label: '7-DAY YIELD FORECAST', value: '+18% ↗', sub: 'దిగుబడి అంచనా' },
            ].map((m) => (
              <div key={m.label} className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                <div className="flex items-center gap-2">
                  <m.icon className="h-4 w-4 text-emerald-400" />
                  <span className="text-[9px] font-bold text-white/70">{m.label}</span>
                </div>
                <p className="mt-1 text-xs font-extrabold text-white">{m.value}</p>
                <p className="text-[9px] text-white/50">{m.sub}</p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => router.push('/disease-scanner')}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-extrabold text-black shadow-[0_0_20px_rgba(0,255,136,0.45)]"
          >
            <span className="h-4 w-4 rounded-full border-2 border-black/40" />
            📡 SCAN FIELD / స్కాన్
          </button>
        </section>

        {/* Section 2 */}
        <section className={`${glass} p-4`}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-emerald-300">🌾 LIVE MANDI PREDICTION / మండి ధరలు</h2>
              <p className="text-[10px] text-white/60">🟢 APMC REAL-TIME FEED • {selectedCrop.toUpperCase()}</p>
            </div>
            <button type="button" className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-cyan-300">
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {crops.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCrop(c.id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                  selectedCrop === c.id
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_12px_rgba(0,255,136,0.35)]'
                    : 'border-white/10 bg-white/5 text-white/70'
                }`}
              >
                {c.en} / {c.te}
                {selectedCrop === c.id && <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />}
              </button>
            ))}
            <button type="button" className="shrink-0 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-white/70">
              + Add Crop
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-3">
              <p className="text-[9px] font-bold text-cyan-300">CURRENT MANDI PRICE (నేడు)</p>
              <p className="mt-1 text-lg font-extrabold">₹24.41 / kg</p>
              <p className="text-[9px] text-white/60">Min: ₹22.50 • Max: ₹26.00</p>
              <svg className="mt-2 h-8 w-full" viewBox="0 0 100 30" preserveAspectRatio="none">
                <polyline points="0,20 10,18 20,22 30,15 40,17 50,12 60,14 70,10 80,13 90,8 100,11" fill="none" stroke="#22d3ee" strokeWidth="2" />
              </svg>
            </div>
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-3">
              <p className="text-[9px] font-bold text-emerald-300">🤖 AI PREDICTIVE PRICE (రేపటి అంచనా)</p>
              <p className="mt-1 text-lg font-extrabold">₹24.41 / kg</p>
              <span className="inline-block rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-bold text-emerald-300">+0.0% STABLE • 97.4% CONFIDENCE</span>
              <svg className="mt-2 h-8 w-full" viewBox="0 0 100 30" preserveAspectRatio="none">
                <polyline points="0,18 10,17 20,16 30,15 40,14 50,13 60,12 70,12 80,11 90,10 100,10" fill="none" stroke="#facc15" strokeWidth="2" />
              </svg>
            </div>
          </div>
        </section>

        {/* Section 3 */}
        <section>
          <h2 className="mb-2 text-sm font-extrabold text-white/90">AI Integrated Bio-Doctor & Tools</h2>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {[
              { icon: '🩺', title: 'AI Crop Doctor', sub: 'Scan leaf & prescribe in 1.5s', border: 'border-emerald-400/40', onClick: () => router.push('/disease-scanner') },
              { icon: '🌦️', title: 'Weather & Irrigation', sub: 'Next 48h rain risk 12%', border: 'border-cyan-400/40', onClick: () => router.push('/weather') },
              { icon: '💰', title: 'Direct Mandi Sell', sub: 'Sell directly & freight pool', border: 'border-amber-400/40', onClick: () => router.push('/sell') },
            ].map((c) => (
              <button
                key={c.title}
                type="button"
                onClick={c.onClick}
                className={`min-w-[200px] rounded-2xl border ${c.border} bg-white/5 p-4 text-left backdrop-blur-xl`}
              >
                <div className="text-2xl">{c.icon}</div>
                <p className="mt-2 text-sm font-extrabold">{c.title}</p>
                <p className="text-[10px] text-white/60">{c.sub}</p>
                <ChevronRight className="mt-2 h-4 w-4 text-white/40" />
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Floating AI Generator */}
      <button
        type="button"
        onClick={() => setAssistantOpen(true)}
        className="fixed bottom-24 right-4 z-40 flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-[#051126]/80 px-3 py-2 shadow-[0_0_24px_rgba(0,255,136,0.35)] backdrop-blur-xl"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
          <Bot className="h-4 w-4" />
        </span>
        <div className="text-left">
          <p className="text-[10px] font-extrabold">🤖 AI GENERATOR</p>
          <p className="text-[9px] text-white/60">AI సహాయకుడు</p>
        </div>
        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[8px] font-bold text-emerald-300">Ask AI • సహాయం</span>
      </button>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-emerald-500/20 bg-[#051126]/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-md items-end justify-around px-2 py-2">
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex flex-col items-center gap-0.5 text-emerald-400">
            <HomeIcon className="h-5 w-5" />
            <span className="text-[9px] font-bold">ఇల్లు / Home</span>
          </button>
          <button type="button" onClick={() => router.push('/mandi')} className="flex flex-col items-center gap-0.5 text-white/70">
            <ShoppingBag className="h-5 w-5" />
            <span className="text-[9px] font-bold">మండి / Mandi</span>
          </button>
          <button
            type="button"
            onClick={() => router.push('/disease-scanner')}
            className="relative -mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-black shadow-[0_0_24px_rgba(0,255,136,0.6)]"
          >
            <ScanLine className="h-6 w-6" />
            <span className="absolute -bottom-5 text-[9px] font-bold text-white/80">AI స్కాన్</span>
          </button>
          <button type="button" onClick={() => router.push('/orders')} className="flex flex-col items-center gap-0.5 text-white/70">
            <ShoppingBag className="h-5 w-5" />
            <span className="text-[9px] font-bold">ఆర్డర్స్ / Orders</span>
          </button>
          <button type="button" onClick={() => setProfileOpen(true)} className="flex flex-col items-center gap-0.5 text-white/70">
            <User className="h-5 w-5" />
            <span className="text-[9px] font-bold">ప్రొఫైల్ / Profile</span>
          </button>
        </div>
      </nav>

      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />

      <Dialog open={assistantOpen} onOpenChange={setAssistantOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: TELUGU_FONT }}>AI Assistant / AI సహాయకుడు</DialogTitle>
          </DialogHeader>
          <VoiceWeatherGuard />
        </DialogContent>
      </Dialog>
    </div>
  )
}