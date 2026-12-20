'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Sprout, Mic, Loader2, Check, ArrowLeft } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { useLanguageStore } from '@/stores/useLanguageStore'
import { useUserStore } from '@/stores/useUserStore'
import { INDIAN_STATES, districtsForState } from '@/data/indianDistricts'
import { saveUserSession, loadUserSession } from '@/lib/session'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import AppSplash from '@/components/common/AppSplash'

const CROPS = [
  { key: 'Tomato', te: 'టమోటా', en: 'Tomato', emoji: '🍅' },
  { key: 'Jowar', te: 'జొన్న', en: 'Jowar', emoji: '🌾' },
  { key: 'Chilli', te: 'మిరప', en: 'Chilli', emoji: '🌶️' },
  { key: 'Rice', te: 'వరి', en: 'Rice', emoji: '🍚' },
]

export default function ProfileSetupPage() {
  const router = useRouter()
  const lang = useLanguageStore((s) => s.lang)
  const setLang = useLanguageStore((s) => s.setLang)
  const {
    user,
    isAuthenticated,
    hydrated,
    initialized,
    initializing,
    initialize,
    setUserRole,
    updateProfile,
  } = useAuthStore()
  const setAppRole = useUserStore((s) => s.setRole)

  const [name, setName] = useState('')
  const [state, setState] = useState('Andhra Pradesh')
  const [district, setDistrict] = useState('')
  const [selectedCrops, setSelectedCrops] = useState<string[]>([])
  const [shopName, setShopName] = useState('')
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const recognitionRef = useRef<any>(null)

  const role: 'FARMER' | 'BUYER' = user?.role === 'BUYER' ? 'BUYER' : 'FARMER'

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    if (hydrated && initialized && !initializing && (!isAuthenticated || !user)) {
      router.replace('/login')
    }
  }, [hydrated, initialized, initializing, isAuthenticated, user, router])

  // default district when state changes
  useEffect(() => {
    const list = districtsForState(state)
    if (list.length > 0) {
      setDistrict((prev) => (list.includes(prev) ? prev : list[0]))
    } else {
      setDistrict('')
    }
  }, [state])

  // hydrate name from user
  useEffect(() => {
    if (user?.name && user.name !== 'User') setName(user.name)
  }, [user])

  const toggleLang = () => setLang(lang === 'te' ? 'en' : 'te')

  const toggleCrop = (key: string) => {
    setSelectedCrops((prev) =>
      prev.includes(key) ? prev.filter((c) => c !== key) : [...prev, key],
    )
  }

  const startMic = () => {
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      setError('Speech recognition not supported in this browser.')
      return
    }
    try {
      const rec = new SR()
      rec.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      rec.interimResults = false
      rec.maxAlternatives = 1
      rec.onresult = (e: any) => {
        const transcript = e.results?.[0]?.[0]?.transcript
        if (transcript) setName((prev) => (prev ? prev + ' ' + transcript : transcript))
        setListening(false)
      }
      rec.onerror = () => setListening(false)
      rec.onend = () => setListening(false)
      recognitionRef.current = rec
      setListening(true)
      rec.start()
    } catch {
      setListening(false)
    }
  }

  const stopMic = () => {
    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore
    }
    setListening(false)
  }

  const handleSave = async () => {
    setError('')
    if (!name.trim()) {
      setError('మీ పేరు వేయండి (Please enter your name.)')
      return
    }
    if (!district) {
      setError('Please select your district.')
      return
    }
    setBusy(true)
    const cleanName = name.trim()
    const appRole = role === 'BUYER' ? 'buyer' : 'farmer'
    setAppRole(appRole)
    setUserRole(role)

    // Save to Supabase (best effort)
    try {
      if (isSupabaseConfigured && user?.id) {
        await supabase.auth.updateUser({ data: { full_name: cleanName, village: district, role: role.toLowerCase() } })
        await supabase
          .from('profiles')
          .upsert(
            {
              id: user.id,
              full_name: cleanName,
              phone: user.phone || '',
              village: `${district}, ${state}`,
              role: role.toLowerCase(),
            },
            { onConflict: 'id' },
          )
      }
    } catch (e) {
      console.warn('Supabase profile save failed:', e)
    }

    // localStorage fallback
    try {
      updateProfile({ name: cleanName, address: `${district}, ${state}` })
      const stored = loadUserSession()
      if (stored) {
        saveUserSession({
          ...stored,
          name: cleanName,
          role,
          state,
          district,
          mainCrops: role === 'FARMER' ? selectedCrops : [],
          shopName: role === 'BUYER' ? shopName.trim() : undefined,
          profileCompleted: true,
          language: lang,
        })
      } else {
        saveUserSession({
          id: user?.id || `demo-${Date.now()}`,
          name: cleanName,
          role,
          provider: 'demo',
          createdAt: new Date().toISOString(),
          state,
          district,
          mainCrops: role === 'FARMER' ? selectedCrops : [],
          shopName: role === 'BUYER' ? shopName.trim() : undefined,
          profileCompleted: true,
          language: lang,
        })
      }
    } catch (e) {
      console.warn('localStorage profile save failed:', e)
    }

    setBusy(false)
    router.replace(role === 'BUYER' ? '/buyer' : '/farmer')
  }

  if (!hydrated || !initialized || initializing) {
    return <AppSplash message="Loading FreshFarm AI..." />
  }
  if (!isAuthenticated || !user) {
    return <AppSplash message="Redirecting to login..." />
  }

  const districts = districtsForState(state)

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-emerald-50 to-amber-50 flex flex-col px-5 py-6">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#15803D] to-[#0D9488] text-white shadow">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="font-bold text-gray-900">FreshFarm AI</span>
        </div>
        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-sm"
        >
          <span className={lang === 'te' ? 'text-emerald-700' : 'text-gray-400'}>తెలుగు</span>
          <span className="text-gray-300">/</span>
          <span className={lang === 'en' ? 'text-emerald-700' : 'text-gray-400'}>EN</span>
        </button>
      </div>

      <div className="w-full max-w-md mx-auto flex-1">
        {/* Header */}
        <div className="text-center mb-5">
          <h1 className="text-xl font-extrabold text-gray-900">మీ వివరాలు (Profile Setup)</h1>
          <div className="inline-flex mt-2 px-3 py-1 rounded-full bg-emerald-100 text-[#15803D] text-xs font-bold">
            అడుగు 1/1 (Step 1 of 1)
          </div>
          <p className="text-sm text-gray-500 mt-2">
            {role === 'FARMER'
              ? 'రైతు ప్రొఫైల్ పూర్తి చేయండి'
              : 'బయర్ ప్రొఫైల్ పూర్తి చేయండి'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100">{error}</div>
        )}

        {/* Name */}
        <div className="mb-4">
          <label className="block text-sm font-bold text-gray-800 mb-2">
            మీ పేరు (Your Name)
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="మీ పేరు వేయండి (Enter Your Name)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3 pr-12"
            />
            <button
              type="button"
              onClick={listening ? stopMic : startMic}
              className={`absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full ${listening ? 'bg-red-100 text-red-600' : 'bg-emerald-50 text-[#15803D]'}`}
              aria-label="Voice input"
            >
              <Mic className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Location */}
        <div className="mb-4">
          <p className="text-sm font-bold text-gray-800 mb-2">మీ ప్రాంతం (Your Location)</p>
          <div className="space-y-2">
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3 bg-white"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3 bg-white"
            >
              {districts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Crops / Shop */}
        {role === 'FARMER' ? (
          <div className="mb-5">
            <p className="text-sm font-bold text-gray-800 mb-1">మీ ముఖ్య పంటలు (Select Main Crops)</p>
            <p className="text-xs text-gray-500 mb-3">పండించే పంటలను ఎంచుకోండి (Tap to select)</p>
            <div className="grid grid-cols-4 gap-2">
              {CROPS.map((c) => {
                const selected = selectedCrops.includes(c.key)
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => toggleCrop(c.key)}
                    className={`relative rounded-xl border-2 p-2 text-center transition ${selected ? 'border-[#15803D] bg-emerald-50' : 'border-gray-200 bg-white'}`}
                  >
                    {selected && (
                      <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#15803D] text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                    <div className="text-2xl">{c.emoji}</div>
                    <p className="text-[10px] font-bold text-gray-900 mt-1">{c.te}</p>
                    <p className="text-[9px] text-gray-500">{c.en}</p>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="mb-5">
            <label className="block text-sm font-bold text-gray-800 mb-2">
              షాప్ / వ్యాపారం పేరు (Shop / Business Name)
            </label>
            <input
              type="text"
              placeholder="Optional"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3"
            />
          </div>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={busy}
          className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#15803D] to-[#0D9488] text-white font-bold shadow-lg border-2 border-amber-300/60 disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          ప్రారంభించండి (Start) →
        </button>

        <div className="mt-6 text-center text-xs text-gray-400">
          మీ సమాచారం సురక్షితం • నమ్మకమైన సేవ
        </div>
      </div>
    </div>
  )
}
