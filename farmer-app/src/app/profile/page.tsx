'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ChevronRight,
  Camera,
  Coins,
  X,
  Home,
  ShoppingBag,
  PlayCircle,
  BookOpen,
  User,
  CloudSun,
  Newspaper,
  Landmark,
  FileText,
  ShieldCheck,
  Sprout,
  MapPin,
  Users,
  Settings,
  Gift,
  ScanLine,
  FlaskConical,
  Star,
  CheckCircle2,
} from 'lucide-react'

type ProfileState = {
  name: string
  location: string
  phone: string
  farmArea: string
  crops: string[]
  coins: number
  avatar: string | null
  district: string
  village: string
}

const DEFAULT_PROFILE: ProfileState = {
  name: 'Ramaiah (Anji) / రామయ్య',
  location: 'Madanapalle, Chittoor District, AP',
  phone: '+91 98480 22338',
  farmArea: '12.4 Acres',
  crops: ['Tomato', 'Onion', 'Chilli'],
  coins: 250,
  avatar: null,
  district: 'Chittoor',
  village: 'Madanapalle',
}

const ALL_CROPS = ['Tomato', 'Onion', 'Chilli', 'Paddy', 'Cotton', 'Jowar', 'Groundnut', 'Turmeric', 'Banana']

function loadProfile(): ProfileState {
  try {
    const raw = localStorage.getItem('freshfarm-profile')
    if (raw) return { ...DEFAULT_PROFILE, ...JSON.parse(raw) }
  } catch {
    // Ignore.
  }
  return DEFAULT_PROFILE
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileState>(DEFAULT_PROFILE)
  const [hydrated, setHydrated] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [coinsOpen, setCoinsOpen] = useState(false)
  const [locationOpen, setLocationOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [settingsState, setSettingsState] = useState({ language: 'English', theme: 'Dark Emerald', alerts: true })
  const fileRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState<ProfileState>(DEFAULT_PROFILE)

  useEffect(() => {
    const loaded = loadProfile()
    setProfile(loaded)
    setForm(loaded)
    try {
      const raw = localStorage.getItem('freshfarm-settings')
      if (raw) setSettingsState(JSON.parse(raw))
    } catch {
      // Ignore.
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem('freshfarm-profile', JSON.stringify(profile))
    } catch {
      // Ignore.
    }
  }, [profile, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem('freshfarm-settings', JSON.stringify(settingsState))
    } catch {
      // Ignore.
    }
  }, [settingsState, hydrated])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2000)
  }

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setProfile((p) => ({ ...p, avatar: String(reader.result) }))
      showToast('Photo updated')
    }
    reader.readAsDataURL(file)
  }

  const openEdit = () => {
    setForm(profile)
    setEditOpen(true)
  }

  const saveProfile = () => {
    setProfile(form)
    setEditOpen(false)
    showToast('Profile saved / సేవ్ అయింది')
  }

  const toggleCrop = (crop: string) => {
    setForm((f) => ({
      ...f,
      crops: f.crops.includes(crop) ? f.crops.filter((c) => c !== crop) : [...f.crops, crop],
    }))
  }

  const saveLocation = (village: string, district: string) => {
    setProfile((p) => ({ ...p, village, district, location: `${village}, ${district} District, AP` }))
    setLocationOpen(false)
    showToast('Location updated')
  }

  if (!hydrated) {
    return <div className="min-h-screen bg-[#06241B]" />
  }

  const Row = ({ icon: Icon, label, badge, href, onClick }: { icon: any; label: string; badge?: string; href?: string; onClick?: () => void }) => {
    const content = (
      <div className="flex items-center gap-3 rounded-2xl px-2 py-3 transition-colors hover:bg-white/5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
          <Icon className="h-4 w-4" />
        </span>
        <span className="flex-1 text-sm font-semibold text-white">{label}</span>
        {badge && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">{badge}</span>}
        <ChevronRight className="h-4 w-4 text-white/40" />
      </div>
    )
    if (href) return <Link href={href}>{content}</Link>
    return <button type="button" onClick={onClick} className="w-full text-left">{content}</button>
  }

  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center justify-between px-4 pt-4">
        <div>
          <h1 className="text-lg font-extrabold">More • ప్రొఫైల్</h1>
          <p className="text-[11px] text-white/60">FreshFarm Farmer Portal • రైతు పోర్టల్</p>
        </div>
        <button type="button" onClick={() => setCoinsOpen(true)} className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300">
          🪙 {profile.coins} Coins
        </button>
      </header>

      <main className="mx-auto w-full max-w-md space-y-4 px-4 pt-4">
        {/* Profile card */}
        <section className="rounded-3xl border border-emerald-500/20 bg-[#0A2E23] p-5 text-center shadow-sm">
          <div className="relative mx-auto h-24 w-24">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-400/40 bg-emerald-500/10 text-3xl">
              {profile.avatar ? <img src={profile.avatar} alt="avatar" className="h-full w-full object-cover" /> : '👨‍🌾'}
            </div>
            <button type="button" onClick={() => fileRef.current?.click()} className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white shadow">
              <Camera className="h-4 w-4" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
          </div>
          <h2 className="mt-3 text-lg font-extrabold">{profile.name}</h2>
          <p className="text-xs text-white/60">{profile.location} • ID: AP-45920</p>
          <button type="button" onClick={openEdit} className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white">
            ✏️ Edit Profile / ప్రొఫైల్ మార్చు
          </button>
        </section>

        {/* Progress banner */}
        <section className="flex items-center justify-between rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-4">
          <div className="flex-1">
            <p className="text-xs font-bold text-cyan-200">Complete your profile • మీ ప్రొఫైల్ పూర్తి చేయండి (90%)</p>
            <div className="mt-2 h-2 w-full rounded-full bg-white/10">
              <div className="h-2 w-[90%] rounded-full bg-cyan-400" />
            </div>
          </div>
          <button type="button" onClick={openEdit} className="ml-3 text-xl text-cyan-300">→</button>
        </section>

        {/* Section 1 */}
        <section className="rounded-3xl border border-emerald-500/20 bg-[#0A2E23] p-3">
          <h3 className="px-2 pb-2 text-xs font-extrabold uppercase tracking-wider text-white/50">Quick Links / త్వరిత లింకులు</h3>
          <Row icon={CloudSun} label="Weather / వాతావరణం" href="/weather" />
          <Row icon={Newspaper} label="News / వ్యవసాయ వార్తలు" badge="2" href="/news" />
          <Row icon={Landmark} label="Government Schemes / ప్రభుత్వ పథకాలు" href="/schemes" />
          <Row icon={FileText} label="Expert Articles / నిపుణుల సలహాలు" href="/articles" />
        </section>

        {/* Section 2 */}
        <section className="rounded-3xl border border-emerald-500/20 bg-[#0A2E23] p-3">
          <h3 className="px-2 pb-2 text-xs font-extrabold uppercase tracking-wider text-white/50">My Services / నా సేవలు</h3>
          <Row icon={ShieldCheck} label="Verify Products / ఉత్పత్తుల తనిఖీ" href="/verify-products" />
          <Row icon={ScanLine} label="Crop Doctor / పంట రోగాల స్కానర్" href="/disease-scanner" />
          <Row icon={FlaskConical} label="Explore Products / వ్యవసాయ ఉత్పత్తులు" href="/products" />
        </section>

        {/* Section 3 */}
        <section className="rounded-3xl border border-emerald-500/20 bg-[#0A2E23] p-3">
          <h3 className="px-2 pb-2 text-xs font-extrabold uppercase tracking-wider text-white/50">My Account / నా ఖాతా</h3>
          <Row icon={Coins} label="FreshFarm Coins / కాయిన్స్" onClick={() => setCoinsOpen(true)} />
          <Row icon={ScanLine} label="My Scanned Products / స్కాన్ చేసినవి" href="/scan-history" />
          <Row icon={MapPin} label="Change Location / గ్రామం మార్చండి" onClick={() => setLocationOpen(true)} />
          <Row icon={Sprout} label="Manage Crops / నా పంటలు" href="/farmer/crops" />
          <Row icon={Users} label="Invite Friends / స్నేహితులను ఆహ్వానించండి" onClick={() => setShareOpen(true)} />
          <Row icon={Settings} label="Settings / సెట్టింగులు" onClick={() => setSettingsOpen(true)} />
        </section>

        {/* Feedback */}
        <button type="button" onClick={() => setFeedbackOpen(true)} className="flex w-full items-center gap-3 rounded-3xl border border-emerald-500/20 bg-[#0A2E23] p-4 text-left">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
            <Star className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-extrabold">Give Feedback / అభిప్రాయం తెలపండి</p>
            <p className="text-[10px] text-white/50">Help us improve FreshFarm AI</p>
          </div>
          <ChevronRight className="h-4 w-4 text-white/40" />
        </button>

        <footer className="py-4 text-center text-xs text-white/50">
          <p>Trusted by lakhs of farmers! / లక్షలాది రైతుల నమ్మకం!</p>
          <p className="mt-1 font-bold text-white/70">FreshFarm • Farmer Portal</p>
        </footer>
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-emerald-500/20 bg-[#051126]/90 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-md items-end justify-around px-2 py-2">
          <Link href="/" className="flex flex-col items-center gap-0.5 text-white/70">
            <Home className="h-5 w-5" />
            <span className="text-[9px] font-bold">Home</span>
          </Link>
          <Link href="/mandi" className="flex flex-col items-center gap-0.5 text-white/70">
            <ShoppingBag className="h-5 w-5" />
            <span className="text-[9px] font-bold">Mandi</span>
          </Link>
          <Link href="/videos" className="flex flex-col items-center gap-0.5 text-white/70">
            <PlayCircle className="h-5 w-5" />
            <span className="text-[9px] font-bold">Videos</span>
          </Link>
          <Link href="/advisory" className="flex flex-col items-center gap-0.5 text-white/70">
            <BookOpen className="h-5 w-5" />
            <span className="text-[9px] font-bold">Advisory</span>
          </Link>
          <Link href="/profile" className="flex flex-col items-center gap-0.5 text-emerald-400">
            <User className="h-5 w-5" />
            <span className="text-[9px] font-bold">More</span>
          </Link>
        </div>
      </nav>

      {/* Edit modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-5 text-white">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Edit Profile / ప్రొఫైల్ మార్చు</h2>
              <button type="button" onClick={() => setEditOpen(false)}><X className="h-5 w-5 text-white/60" /></button>
            </div>
            <div className="mt-4 space-y-3">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm" />
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm" />
              <input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} placeholder="Village" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm" />
              <input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} placeholder="District" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm" />
              <input value={form.farmArea} onChange={(e) => setForm({ ...form, farmArea: e.target.value })} placeholder="Farm Size" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm" />
              <div>
                <p className="text-[10px] font-bold text-white/60">Crops</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALL_CROPS.map((c) => (
                    <button key={c} type="button" onClick={() => toggleCrop(c)} className={`rounded-full border px-3 py-1 text-xs font-bold ${form.crops.includes(c) ? 'border-emerald-400 bg-emerald-600 text-white' : 'border-white/10 bg-white/5 text-white/70'}`}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button type="button" onClick={saveProfile} className="mt-4 w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white">
              Save / సేవ్ చేయి
            </button>
          </div>
        </div>
      )}

      {/* Coins modal */}
      {coinsOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-5 text-white">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">FreshFarm Coins / కాయిన్స్</h2>
              <button type="button" onClick={() => setCoinsOpen(false)}><X className="h-5 w-5 text-white/60" /></button>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-amber-300">🪙 {profile.coins} Coins</p>
            <ul className="mt-3 space-y-2 text-xs text-white/70">
              <li>+50 coins — Profile completed</li>
              <li>+100 coins — First crop listed</li>
              <li>+100 coins — Disease scan used</li>
            </ul>
            <button type="button" onClick={() => setCoinsOpen(false)} className="mt-4 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white">Close</button>
          </div>
        </div>
      )}

      {/* Location modal */}
      {locationOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-5 text-white">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Change Location / గ్రామం మార్చండి</h2>
              <button type="button" onClick={() => setLocationOpen(false)}><X className="h-5 w-5 text-white/60" /></button>
            </div>
            <div className="mt-4 space-y-3">
              <input id="villageInput" defaultValue={profile.village} placeholder="Village" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm" />
              <input id="districtInput" defaultValue={profile.district} placeholder="District" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm" />
            </div>
            <button type="button" onClick={() => {
              const v = (document.getElementById('villageInput') as HTMLInputElement).value
              const d = (document.getElementById('districtInput') as HTMLInputElement).value
              saveLocation(v, d)
            }} className="mt-4 w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white">
              Save Location
            </button>
          </div>
        </div>
      )}

      {/* Share modal */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-5 text-white">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Invite Friends / స్నేహితులను ఆహ్వానించండి</h2>
              <button type="button" onClick={() => setShareOpen(false)}><X className="h-5 w-5 text-white/60" /></button>
            </div>
            <p className="mt-3 text-xs text-white/70">Share FreshFarm AI with your friends and earn coins.</p>
            <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs">https://freshfarm.ai/invite/ramaiah</div>
            <button type="button" onClick={() => { navigator.clipboard?.writeText('https://freshfarm.ai/invite/ramaiah'); showToast('Link copied') }} className="mt-4 w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white">
              Copy Invite Link
            </button>
          </div>
        </div>
      )}

      {/* Settings modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-5 text-white">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Settings / సెట్టింగులు</h2>
              <button type="button" onClick={() => setSettingsOpen(false)}><X className="h-5 w-5 text-white/60" /></button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-white/80">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span>Language</span>
                <button type="button" onClick={() => setSettingsState((s) => ({ ...s, language: s.language === 'English' ? 'Telugu' : 'English' }))} className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                  {settingsState.language}
                </button>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span>Theme</span>
                <button type="button" onClick={() => setSettingsState((s) => ({ ...s, theme: s.theme === 'Dark Emerald' ? 'Light' : 'Dark Emerald' }))} className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                  {settingsState.theme}
                </button>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span>Alerts</span>
                <button type="button" onClick={() => setSettingsState((s) => ({ ...s, alerts: !s.alerts }))} className={`rounded-full px-3 py-1 text-xs font-bold text-white ${settingsState.alerts ? 'bg-emerald-600' : 'bg-white/10'}`}>
                  {settingsState.alerts ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
            <button type="button" onClick={() => setSettingsOpen(false)} className="mt-4 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white">Close</button>
          </div>
        </div>
      )}

      {/* Feedback modal */}
      {feedbackOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-5 text-white">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Give Feedback / అభిప్రాయం</h2>
              <button type="button" onClick={() => setFeedbackOpen(false)}><X className="h-5 w-5 text-white/60" /></button>
            </div>
            <textarea placeholder="Your feedback..." className="mt-4 h-24 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm" />
            <button type="button" onClick={() => { setFeedbackOpen(false); showToast('Feedback submitted') }} className="mt-4 w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white">
              Submit
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg">
          <CheckCircle2 className="mr-1 inline h-4 w-4" />
          {toast}
        </div>
      )}
    </div>
  )
}