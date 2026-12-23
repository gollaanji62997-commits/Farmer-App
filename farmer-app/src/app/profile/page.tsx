'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  X,
  LogOut,
  User,
  Phone,
  MapPin,
  Sprout,
  ShoppingBag,
  MessageCircle,
  CloudSun,
  Receipt,
  ShieldCheck,
  PlayCircle,
  Landmark,
  CheckCircle2,
} from 'lucide-react'

type Role = 'Farmer' | 'Buyer'

type Profile = {
  name: string
  email: string
  role: Role
  village: string
  district: string
  phone: string
  acres: string
  crops: string[]
  photo: string | null
  verifiedId: string
}

const DEFAULT_PROFILE: Profile = {
  name: 'Ramesh Reddy',
  email: 'ramesh@freshfarm.ai',
  role: 'Farmer',
  village: 'Madanapalle',
  district: 'Chittoor',
  phone: '+91 98480 22338',
  acres: '5.2',
  crops: ['Tomato', 'Onion'],
  photo: null,
  verifiedId: 'FF-AP-45920',
}

const COMMON_CROPS = ['Tomato', 'Onion', 'Chilli', 'Paddy', 'Cotton', 'Jowar', 'Groundnut', 'Turmeric', 'Banana']

function loadProfile(): Profile {
  try {
    const rawUser = localStorage.getItem('ff_user')
    const user = rawUser ? JSON.parse(rawUser) : null
    let photo: string | null = null
    try {
      photo = localStorage.getItem('ff_profile_photo')
    } catch {
      photo = null
    }
    if (user && typeof user === 'object') {
      return {
        name: user.name || DEFAULT_PROFILE.name,
        email: user.email || DEFAULT_PROFILE.email,
        role: user.role === 'Buyer' ? 'Buyer' : 'Farmer',
        village: user.village || DEFAULT_PROFILE.village,
        district: user.district || DEFAULT_PROFILE.district,
        phone: user.phone || DEFAULT_PROFILE.phone,
        acres: user.acres || DEFAULT_PROFILE.acres,
        crops: Array.isArray(user.crops) ? user.crops : DEFAULT_PROFILE.crops,
        photo: user.photo || photo || null,
        verifiedId: user.verifiedId || DEFAULT_PROFILE.verifiedId,
      }
    }
    return { ...DEFAULT_PROFILE, photo }
  } catch {
    return DEFAULT_PROFILE
  }
}

function saveProfileToStorage(profile: Profile) {
  try {
    const existing = localStorage.getItem('ff_user')
    const base = existing ? JSON.parse(existing) : {}
    const merged = { ...base, name: profile.name, email: profile.email, role: profile.role, village: profile.village, district: profile.district, phone: profile.phone, acres: profile.acres, crops: profile.crops, photo: profile.photo, verifiedId: profile.verifiedId }
    localStorage.setItem('ff_user', JSON.stringify(merged))
  } catch {
    // ignore
  }
  try {
    if (profile.photo) localStorage.setItem('ff_profile_photo', profile.photo)
    else localStorage.removeItem('ff_profile_photo')
  } catch {
    // ignore
  }
}

export default function ProfilePage() {
  const router = useRouter()
  const [hydrated, setHydrated] = useState(false)
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE)
  const [editOpen, setEditOpen] = useState(false)
  const [form, setForm] = useState<Profile>(DEFAULT_PROFILE)
  const [toast, setToast] = useState<string | null>(null)
  const [settings, setSettings] = useState<{ language: 'తెలుగు' | 'English'; voiceAlerts: boolean; notifications: boolean }>({
    language: 'తెలుగు',
    voiceAlerts: true,
    notifications: true,
  })
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const modalFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const loaded = loadProfile()
    setProfile(loaded)
    setForm(loaded)
    try {
      const raw = localStorage.getItem('ff_settings')
      if (raw) {
        const parsed = JSON.parse(raw)
        setSettings({
          language: parsed.language === 'English' ? 'English' : 'తెలుగు',
          voiceAlerts: parsed.voiceAlerts !== false,
          notifications: parsed.notifications !== false,
        })
      }
    } catch {
      // ignore
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem('ff_settings', JSON.stringify(settings))
    } catch {
      // ignore
    }
  }, [settings, hydrated])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(id)
  }, [toast])

  const showToast = (msg: string) => setToast(msg)

  const completion = () => {
    let filled = 0
    const total = 7
    if (profile.name.trim()) filled++
    if (profile.photo) filled++
    if (profile.phone.trim()) filled++
    if (profile.village.trim()) filled++
    if (profile.district.trim()) filled++
    if (profile.acres.trim()) filled++
    if (profile.crops.length > 0) filled++
    return Math.round((filled / total) * 100)
  }

  const handlePhotoFile = (file: File, target: 'profile' | 'form') => {
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result)
      if (dataUrl.length > 1_500_000) {
        showToast('Image too large. Please choose a smaller photo.')
        return
      }
      if (target === 'profile') {
        const updated = { ...profile, photo: dataUrl }
        setProfile(updated)
        saveProfileToStorage(updated)
        showToast('Profile photo updated!')
      } else {
        setForm((f) => ({ ...f, photo: dataUrl }))
      }
    }
    reader.readAsDataURL(file)
  }

  const onPhotoChange = (e: React.ChangeEvent<HTMLInputElement>, target: 'profile' | 'form') => {
    const file = e.target.files?.[0]
    if (!file) return
    handlePhotoFile(file, target)
    e.target.value = ''
  }

  const openEdit = () => {
    setForm(profile)
    setEditOpen(true)
  }

  const saveEdit = () => {
    if (!form.name.trim()) {
      showToast('Name is required.')
      return
    }
    if (!form.phone.trim()) {
      showToast('Phone is required.')
      return
    }
    const crops = form.crops.length ? form.crops : form.crops
    const updated = { ...form, crops }
    setProfile(updated)
    saveProfileToStorage(updated)
    setEditOpen(false)
    showToast('Profile updated successfully!')
  }

  const toggleCrop = (crop: string) => {
    setForm((f) => ({
      ...f,
      crops: f.crops.includes(crop) ? f.crops.filter((c) => c !== crop) : [...f.crops, crop],
    }))
  }

  const removePhoto = (target: 'profile' | 'form') => {
    if (target === 'profile') {
      const updated = { ...profile, photo: null }
      setProfile(updated)
      saveProfileToStorage(updated)
      showToast('Photo removed.')
    } else {
      setForm((f) => ({ ...f, photo: null }))
    }
  }

  const confirmLogout = () => {
    try {
      localStorage.removeItem('ff_user')
      localStorage.removeItem('ff_admin_session')
    } catch {
      // ignore
    }
    setLogoutOpen(false)
    router.push('/login')
  }

  const clearCachedData = () => {
    if (!window.confirm('Clear all cached demo data?')) return
    try {
      const keys = ['ff_orders_v2', 'ff_disputes', 'ff_reviews', 'ff_voice_chats', 'ff_crop_scans']
      keys.forEach((k) => localStorage.removeItem(k))
    } catch {
      // ignore
    }
    setClearOpen(false)
    showToast('Cached demo data cleared.')
  }

  if (!hydrated) {
    return <div className="min-h-screen bg-[#F4F7F5]" />
  }

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const pct = completion()

  const accountLinks = [
    { label: 'My Orders & History / నా ఆర్డర్లు', href: '/orders', icon: Receipt },
    { label: 'Voice Chat Inbox / వాయిస్ చాట్', href: '/chat', icon: MessageCircle },
    { label: 'Buyer Marketplace / బయర్ మార్కెట్', href: '/buyer', icon: ShoppingBag },
  ]

  const serviceLinks = [
    { label: 'Live Weather / వాతావరణం', href: '/weather', icon: CloudSun },
    { label: 'Live Mandi Rates / మండి ధరలు', href: '/mandi', icon: ShoppingBag },
    { label: 'Government Schemes / ప్రభుత్వ పథకాలు', href: '/schemes', icon: Landmark },
    { label: 'Verify Products (QR) / నకిలీ గుర్తింపు', href: '/verify-products', icon: ShieldCheck },
    { label: 'Learn Farming Videos / వ్యవసాయ వీడియోలు', href: '/videos', icon: PlayCircle },
    { label: 'Admin Command Center', href: '/admin', icon: User },
  ]

  const LinkRow = ({ label, href, icon: Icon }: { label: string; href: string; icon: any }) => (
    <Link href={href} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-gray-50">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#16A34A]">
        <Icon className="h-4 w-4" />
      </span>
      <span className="flex-1 text-sm font-semibold text-[#1E293B]">{label}</span>
      <ChevronRight className="h-4 w-4 text-gray-400" />
    </Link>
  )

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#1E293B]">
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
            <p className="text-sm font-extrabold text-gray-900">Profile • ప్రొఫైల్</p>
          </div>
          <div className="w-[96px]" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Hero card */}
        <section className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 text-center space-y-3">
          <div className="relative mx-auto h-24 w-24">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-200 bg-emerald-50 text-3xl text-[#16A34A]">
              {profile.photo ? (
                <img src={profile.photo} alt="avatar" className="h-full w-full object-cover" />
              ) : (
                <span className="font-extrabold">{initials || '👨‍🌾'}</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#16A34A] text-white shadow"
              aria-label="Edit photo"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onPhotoChange(e, 'profile')} />
          </div>

          <div>
            <h2 className="text-lg font-extrabold text-gray-900">{profile.name}</h2>
            <div className="mt-1 flex items-center justify-center gap-2">
              <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${profile.role === 'Buyer' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                {profile.role}
              </span>
              <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                ID: {profile.verifiedId}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-left text-xs">
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-gray-500">Phone</p>
              <p className="font-bold text-gray-900 flex items-center gap-1"><Phone className="h-3 w-3" /> {profile.phone}</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-gray-500">Village & District</p>
              <p className="font-bold text-gray-900 flex items-center gap-1"><MapPin className="h-3 w-3" /> {profile.village}, {profile.district}</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-gray-500">Farm Size</p>
              <p className="font-bold text-gray-900">{profile.acres} Acres</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-gray-500">Main Crops</p>
              <p className="font-bold text-gray-900">{profile.crops.join(', ') || '-'}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={openEdit}
            className="w-full h-11 rounded-full bg-[#16A34A] text-white text-sm font-bold"
          >
            Edit Profile / ప్రొఫైల్ మార్చండి
          </button>
        </section>

        {/* Completion bar */}
        <section className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <p className="font-bold text-gray-700">Profile Completion</p>
            <p className="font-extrabold text-[#16A34A]">{pct}% Complete</p>
          </div>
          <div className="h-2 w-full rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-[#16A34A]" style={{ width: `${pct}%` }} />
          </div>
        </section>

        {/* My Account */}
        <section className="rounded-2xl bg-white p-3 shadow-sm border border-gray-100">
          <h3 className="px-2 pb-2 text-xs font-extrabold uppercase tracking-wider text-gray-500">MY ACCOUNT / నా ఖాతా</h3>
          {accountLinks.map((l) => (
            <LinkRow key={l.href} label={l.label} href={l.href} icon={l.icon} />
          ))}
        </section>

        {/* Farmer Services */}
        <section className="rounded-2xl bg-white p-3 shadow-sm border border-gray-100">
          <h3 className="px-2 pb-2 text-xs font-extrabold uppercase tracking-wider text-gray-500">FARMER SERVICES / రైతు సేవలు</h3>
          {serviceLinks.map((l) => (
            <LinkRow key={l.href + l.label} label={l.label} href={l.href} icon={l.icon} />
          ))}
        </section>

        {/* Settings */}
        <section className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">SETTINGS / సెట్టింగ్స్</h3>
          <div className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2">
            <span className="text-sm font-semibold text-gray-900">Language / భాష</span>
            <button
              type="button"
              onClick={() => setSettings((s) => ({ ...s, language: s.language === 'తెలుగు' ? 'English' : 'తెలుగు' }))}
              className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
            >
              {settings.language}
            </button>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2">
            <span className="text-sm font-semibold text-gray-900">Voice Alerts / వాయిస్ సూచనలు</span>
            <button
              type="button"
              onClick={() => setSettings((s) => ({ ...s, voiceAlerts: !s.voiceAlerts }))}
              className={`h-9 px-3 rounded-full text-xs font-bold text-white ${settings.voiceAlerts ? 'bg-[#16A34A]' : 'bg-gray-400'}`}
            >
              {settings.voiceAlerts ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2">
            <span className="text-sm font-semibold text-gray-900">Weather & Mandi Notifications / నోటిఫికేషన్లు</span>
            <button
              type="button"
              onClick={() => setSettings((s) => ({ ...s, notifications: !s.notifications }))}
              className={`h-9 px-3 rounded-full text-xs font-bold text-white ${settings.notifications ? 'bg-[#16A34A]' : 'bg-gray-400'}`}
            >
              {settings.notifications ? 'ON' : 'OFF'}
            </button>
          </div>
          <button
            type="button"
            onClick={clearCachedData}
            className="w-full h-11 rounded-full border border-gray-200 bg-white text-sm font-bold text-gray-700"
          >
            Clear Cached Demo Data / క్యాష్ క్లియర్ చేయండి
          </button>
        </section>
      </main>

      {/* Bottom logout */}
      <div className="max-w-3xl mx-auto px-4 pb-6">
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="w-full h-12 rounded-full border border-red-300 bg-white text-sm font-bold text-red-600"
        >
          Logout / లాగౌట్
        </button>
      </div>

      {/* Edit modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">Edit Profile / ప్రొఫైల్ మార్చండి</p>
              <button type="button" onClick={() => setEditOpen(false)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Photo */}
            <div className="flex items-center gap-3">
              <div className="h-16 w-16 rounded-full overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center text-xl text-[#16A34A]">
                {form.photo ? <img src={form.photo} alt="avatar" className="h-full w-full object-cover" /> : <User className="h-6 w-6" />}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => modalFileRef.current?.click()} className="h-9 px-3 rounded-full border border-gray-200 text-xs font-bold text-gray-700">
                  Change Photo
                </button>
                {form.photo && (
                  <button type="button" onClick={() => removePhoto('form')} className="h-9 px-3 rounded-full border border-red-200 text-xs font-bold text-red-600">
                    Remove
                  </button>
                )}
              </div>
              <input ref={modalFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onPhotoChange(e, 'form')} />
            </div>

            <div className="space-y-2">
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Full Name"
                className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
              />
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Phone Number"
                className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
              />
              <input
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                placeholder="Village / Town"
                className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
              />
              <input
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="District"
                className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
              />
              <input
                value={form.acres}
                onChange={(e) => setForm({ ...form, acres: e.target.value })}
                placeholder="Farm Size (Acres)"
                className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
              />
              <div>
                <p className="text-xs font-bold text-gray-700 mb-1">Main Crops (comma separated)</p>
                <input
                  value={form.crops.join(', ')}
                  onChange={(e) => setForm({ ...form, crops: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                  placeholder="Tomato, Onion"
                  className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
                />
                <div className="flex flex-wrap gap-1 mt-2">
                  {COMMON_CROPS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleCrop(c)}
                      className={`rounded-full border px-2 py-1 text-[10px] font-bold ${
                        form.crops.includes(c) ? 'border-[#16A34A] bg-emerald-50 text-[#16A34A]' : 'border-gray-200 bg-white text-gray-700'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={saveEdit}
              className="w-full h-11 rounded-full bg-[#16A34A] text-white font-bold"
            >
              Save Changes / సేవ్ చేయండి
            </button>
          </div>
        </div>
      )}

      {/* Logout modal */}
      {logoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <p className="text-sm font-extrabold text-gray-900">Confirm Logout?</p>
            <p className="text-xs text-gray-600">Are you sure you want to log out?</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setLogoutOpen(false)} className="flex-1 h-10 rounded-full border border-gray-200 bg-white text-sm font-bold text-gray-700">
                Cancel
              </button>
              <button type="button" onClick={confirmLogout} className="flex-1 h-10 rounded-full bg-red-600 text-white text-sm font-bold">
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-emerald-600 text-white text-sm font-bold px-5 py-3 shadow-lg">
          <CheckCircle2 className="mr-1 inline h-4 w-4" />
          {toast}
        </div>
      )}
    </div>
  )
}