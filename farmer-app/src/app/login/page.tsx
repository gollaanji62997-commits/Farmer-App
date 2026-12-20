'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Sprout,
  Eye,
  EyeOff,
  Loader2,
  Check,
  Mail,
  Lock,
  Globe,
  Tractor,
  ShoppingBasket,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import { useLanguageStore } from '@/stores/useLanguageStore'
import { useUserStore } from '@/stores/useUserStore'
import { useAuthStore } from '@/stores/auth-store'
import { saveUserSession, loadUserSession } from '@/lib/session'
import { isFirebaseConfigured, auth } from '@/lib/firebase'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { INDIAN_DISTRICTS } from '@/data/indianDistricts'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  signInWithPopup,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from 'firebase/auth'
import { switchCartUser } from '@/stores/cart-store'
import AppSplash from '@/components/common/AppSplash'

type Mode = 'login' | 'signup'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const router = useRouter()
  const lang = useLanguageStore((s) => s.lang)
  const setLang = useLanguageStore((s) => s.setLang)
  const setAppRole = useUserStore((s) => s.setRole)
  const { user, isAuthenticated, hydrated, initialized, initializing, initialize, setUserRole } = useAuthStore()

  const [mode, setMode] = useState<Mode>('login')
  const [role, setRole] = useState<'FARMER' | 'BUYER'>('FARMER')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  // signup fields
  const [fullName, setFullName] = useState('')
  const [district, setDistrict] = useState('')
  const [village, setVillage] = useState('')
  const [state, setState] = useState('')

  const redirectingRef = useRef(false)

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    if (!auth) return
    setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence).catch(() => {})
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser || redirectingRef.current) return
      redirectingRef.current = true
      try {
        const stored = loadUserSession()
        const userRole: 'FARMER' | 'BUYER' = stored?.role === 'BUYER' ? 'BUYER' : role === 'BUYER' ? 'BUYER' : 'FARMER'
        await completeLogin(fbUser.uid, fbUser.email || email, userRole, stored)
      } catch (e: any) {
        redirectingRef.current = false
      }
    })
    return () => unsub()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remember, role, email])

  useEffect(() => {
    if (hydrated && initialized && !initializing && isAuthenticated && user) {
      let complete = false
      try {
        complete = window.localStorage.getItem('freshfarm_profile_complete') === 'true'
      } catch {
        complete = false
      }
      const target = complete ? (user.role === 'BUYER' ? '/buyer' : '/farmer') : '/profile/setup'
      router.replace(target)
    }
  }, [hydrated, initialized, initializing, isAuthenticated, user, router])

  const isProfileComplete = () => {
    try {
      if (window.localStorage.getItem('freshfarm_profile_complete') === 'true') return true
    } catch {
      // ignore
    }
    const stored = loadUserSession()
    if (stored?.profileCompleted) return true
    if (stored?.district && stored?.state && stored?.name && stored.name !== 'User') return true
    return false
  }

  const completeLogin = async (uid: string, userEmail: string, userRole: 'FARMER' | 'BUYER', stored: ReturnType<typeof loadUserSession>) => {
    const name = stored?.name && stored.name !== 'User' ? stored.name : (userEmail.split('@')[0] || 'User')
    if (stored) {
      saveUserSession({
        ...stored,
        id: uid,
        name,
        email: userEmail,
        role: userRole,
        provider: 'firebase',
        language: lang,
      })
    } else {
      saveUserSession({
        id: uid,
        name,
        email: userEmail,
        role: userRole,
        provider: 'firebase',
        createdAt: new Date().toISOString(),
        language: lang,
      })
    }
    const userObj: any = {
      id: uid,
      email: userEmail,
      name,
      role: userRole === 'BUYER' ? 'BUYER' : 'FARMER',
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    useAuthStore.setState({
      user: userObj,
      isAuthenticated: true,
      isLoading: false,
      hydrated: true,
      initialized: true,
      initializing: false,
      authError: null,
      profileWarning: null,
    })
    setUserRole(userRole)
    setAppRole(userRole === 'BUYER' ? 'buyer' : 'farmer')
    try {
      switchCartUser(uid)
    } catch {
      // ignore
    }
    let complete = isProfileComplete()
    try {
      if (window.localStorage.getItem('freshfarm_profile_complete') === 'true') complete = true
    } catch {
      // ignore
    }
    const target = complete ? (userRole === 'BUYER' ? '/buyer' : '/farmer') : '/profile/setup'
    router.replace(target)
  }

  const syncSupabaseProfile = async (uid: string, userEmail: string, name: string, userRole: 'FARMER' | 'BUYER', dist: string, vill: string, st: string) => {
    if (!isSupabaseConfigured) return
    const row = {
      id: uid,
      full_name: name,
      name,
      email: userEmail,
      role: userRole === 'BUYER' ? 'buyer' : 'farmer',
      district: dist || null,
      village: vill || null,
      state: st || null,
    }
    for (const table of ['users', 'profiles']) {
      try {
        await supabase.from(table).upsert(row, { onConflict: 'id' })
      } catch {
        // ignore
      }
    }
  }

  const mapFirebaseError = (err: any): string => {
    const code = err?.code || ''
    switch (code) {
      case 'auth/email-already-in-use':
        return 'ఈ ఈమెయిల్ ఇప్పటికే వాడుకలో ఉంది (Email already in use.)'
      case 'auth/invalid-email':
        return 'సరైన ఈమెయిల్ వేయండి (Invalid email address.)'
      case 'auth/user-not-found':
        return 'ఖాతా కనుగొనబడలేదు (No account found with this email.)'
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'పాస్‌వర్డ్ తప్పు (Incorrect password.)'
      case 'auth/weak-password':
        return 'పాస్‌వర్డ్ చాలా బలహీనం (Password is too weak.)'
      case 'auth/too-many-requests':
        return 'చాలా ప్రయత్నాలు. కొంచెం తర్వాత ప్రయత్నించండి (Too many attempts. Try again later.)'
      case 'auth/popup-closed-by-user':
        return 'Google లాగిన్ రద్దు చేయబడింది (Google sign-in cancelled.)'
      default:
        return err?.message || 'ఏదో తప్పు జరిగింది (Something went wrong. Try again.)'
    }
  }

  const handleForgot = async () => {
    setError('')
    setInfo('')
    if (!EMAIL_RE.test(email.trim())) {
      setError('మొదట సరైన ఈమెయిల్ వేయండి (Enter a valid email first.)')
      return
    }
    if (!auth) {
      setError('Firebase is not configured. Check .env.local.')
      return
    }
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setInfo('పాస్‌వర్డ్ రీసెట్ లింక్ మీ ఈమెయిల్‌కు పంపబడింది (Reset link sent to your email.)')
    } catch (err: any) {
      setError(mapFirebaseError(err))
    }
  }

  const fetchSupabaseRole = async (uid: string): Promise<string | null> => {
    if (!isSupabaseConfigured) return null
    try {
      const { data } = await supabase.from('profiles').select('role').eq('id', uid).maybeSingle()
      const r = (data as { role?: string } | null)?.role
      if (r) return String(r).toLowerCase()
    } catch {
      // ignore
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (!EMAIL_RE.test(email.trim())) {
      setError('సరైన ఈమెయిల్ వేయండి (Enter a valid email address.)')
      return
    }
    if (password.length < 6) {
      setError('పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి (Password must be at least 6 characters.)')
      return
    }
    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('పేరు వేయండి (Enter your full name.)')
        return
      }
    }
    if (!auth) {
      setError('Firebase is not configured. Check .env.local.')
      return
    }
    setBusy(true)
    redirectingRef.current = true
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
        await syncSupabaseProfile(cred.user.uid, cred.user.email || email.trim(), fullName.trim() || email.split('@')[0], role, district, village, state)
        await completeLogin(cred.user.uid, cred.user.email || email.trim(), role, null)
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
        const stored = loadUserSession()
        const actualRole = await fetchSupabaseRole(cred.user.uid)
        const selectedRole: 'FARMER' | 'BUYER' = role
        if (actualRole && actualRole !== selectedRole.toLowerCase()) {
          await signOut(auth).catch(() => {})
          setError(
            selectedRole === 'FARMER'
              ? 'This email is not registered as a Farmer account.'
              : 'This email is not registered as a Buyer account.',
          )
          redirectingRef.current = false
          setBusy(false)
          return
        }
        const userRole: 'FARMER' | 'BUYER' =
          actualRole === 'buyer' ? 'BUYER' : actualRole === 'farmer' ? 'FARMER' : selectedRole
        await completeLogin(cred.user.uid, cred.user.email || email.trim(), userRole, stored)
      }
    } catch (err: any) {
      redirectingRef.current = false
      setError(mapFirebaseError(err))
    } finally {
      setBusy(false)
    }
  }

  const handleGoogle = async () => {
    if (!auth) {
      setError('Firebase is not configured. Check .env.local.')
      return
    }
    setError('')
    setInfo('')
    setBusy(true)
    redirectingRef.current = true
    try {
      const provider = new GoogleAuthProvider()
      const cred = await signInWithPopup(auth, provider)
      const stored = loadUserSession()
      const actualRole = await fetchSupabaseRole(cred.user.uid)
      const selectedRole: 'FARMER' | 'BUYER' = role
      if (actualRole && actualRole !== selectedRole.toLowerCase()) {
        await signOut(auth).catch(() => {})
        setError(
          selectedRole === 'FARMER'
            ? 'This email is not registered as a Farmer account.'
            : 'This email is not registered as a Buyer account.',
        )
        redirectingRef.current = false
        setBusy(false)
        return
      }
      const userRole: 'FARMER' | 'BUYER' =
        actualRole === 'buyer' ? 'BUYER' : actualRole === 'farmer' ? 'FARMER' : selectedRole
      await syncSupabaseProfile(cred.user.uid, cred.user.email || '', cred.user.displayName || '', userRole, '', '', '')
      await completeLogin(cred.user.uid, cred.user.email || '', userRole, stored)
    } catch (err: any) {
      redirectingRef.current = false
      setError(mapFirebaseError(err))
    } finally {
      setBusy(false)
    }
  }

  const toggleLang = () => {
    setLang(lang === 'te' ? 'en' : 'te')
  }

  if (!hydrated || !initialized || initializing) {
    return <AppSplash message="Loading FreshFarm AI..." />
  }
  if (isAuthenticated && user) {
    return <AppSplash message="Loading FreshFarm AI..." />
  }

  const districts = state ? INDIAN_DISTRICTS[state] || [] : []

  return (
    <div className="min-h-screen bg-[#eef3ee] flex flex-col">
      {/* Hero banner */}
      <div className="relative w-full h-72 sm:h-80 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1600&q=80')",
            backgroundColor: '#1e6f3d',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-[#1e6f3d]/90" />
        {/* top bar */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 pt-4">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-md">
              <Sprout className="h-6 w-6 text-[#1e6f3d]" />
            </span>
            <div className="text-white drop-shadow">
              <p className="font-extrabold text-lg leading-tight">FreshFarm AI</p>
              <p className="text-[11px] opacity-90">వ్యవసాయ మార్కెట్ • Agricultural Marketplace</p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur border border-white/30 px-3 py-1.5 text-xs font-bold text-white"
          >
            <Globe className="h-3.5 w-3.5" />
            <span className={lang === 'te' ? 'text-white' : 'text-white/60'}>తెలుగు</span>
            <span className="text-white/40">|</span>
            <span className={lang === 'en' ? 'text-white' : 'text-white/60'}>EN</span>
          </button>
        </div>
        {/* hero heading */}
        <div className="absolute bottom-6 left-0 right-0 z-20 px-5 text-white">
          <h1 className="text-2xl sm:text-3xl font-extrabold drop-shadow-lg">ఖాతాలోకి ప్రవేశించండి</h1>
          <p className="text-sm opacity-90 mt-1">Welcome to FreshFarm AI</p>
          <p className="text-xs opacity-80 mt-1">ఈమెయిల్ లేదా గూగుల్ ద్వారా సులభంగా (Secure Login via Email & Google)</p>
        </div>
      </div>

      {/* Frosted glass card */}
      <div className="-mt-8 relative z-30 px-4 pb-8 flex-1">
        <div className="max-w-md mx-auto rounded-3xl bg-[#eef3ee]/90 backdrop-blur-xl border border-white/60 shadow-xl p-5 sm:p-6">
          {error && (
            <div className="mb-4 p-3 text-sm text-red-700 bg-red-50 rounded-xl border border-red-100">{error}</div>
          )}
          {info && (
            <div className="mb-4 p-3 text-sm text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-100">{info}</div>
          )}

          {/* Role toggle */}
          <div className="grid grid-cols-2 gap-2 mb-5 bg-white/60 rounded-2xl p-1">
            <button
              type="button"
              onClick={() => setRole('FARMER')}
              className={`h-11 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition ${
                role === 'FARMER' ? 'bg-[#1e6f3d] text-white shadow' : 'text-gray-700'
              }`}
            >
              <Tractor className="h-4 w-4" />
              రైతు (Farmer)
            </button>
            <button
              type="button"
              onClick={() => setRole('BUYER')}
              className={`h-11 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition ${
                role === 'BUYER' ? 'bg-[#1e6f3d] text-white shadow' : 'text-gray-700'
              }`}
            >
              <ShoppingBasket className="h-4 w-4" />
              కొనుగోలుదారు (Buyer)
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">పూర్తి పేరు (Full Name)</label>
                <input
                  type="text"
                  placeholder="రమేష్ కుమార్ (Ramesh Kumar)"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-12 rounded-xl border border-gray-200 bg-white focus:border-[#1e6f3d] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">ఈమెయిల్ చిరునామా (Email Address)</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="email"
                  placeholder="ramesh.farmer@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-12 rounded-xl border border-gray-200 bg-white focus:border-[#1e6f3d] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 pl-10 pr-3"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">పాస్వర్డ్ (Password)</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 rounded-xl border border-gray-200 bg-white focus:border-[#1e6f3d] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 pl-10 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2">రాష్ట్రం (State)</label>
                  <select
                    value={state}
                    onChange={(e) => {
                      setState(e.target.value)
                      setDistrict('')
                    }}
                    className="w-full h-12 rounded-xl border border-gray-200 bg-white focus:border-[#1e6f3d] outline-none text-gray-900 px-3"
                  >
                    <option value="">రాష్ట్రం ఎంచుకోండి (Select state)</option>
                    {Object.keys(INDIAN_DISTRICTS).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2">జిల్లా (District)</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full h-12 rounded-xl border border-gray-200 bg-white focus:border-[#1e6f3d] outline-none text-gray-900 px-3"
                  >
                    <option value="">జిల్లా ఎంచుకోండి (Select district)</option>
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2">గ్రామం (Village)</label>
                  <input
                    type="text"
                    placeholder="గ్రామం (Village)"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="w-full h-12 rounded-xl border border-gray-200 bg-white focus:border-[#1e6f3d] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3"
                  />
                </div>
              </>
            )}

            {mode === 'login' && (
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-[#1e6f3d] focus:ring-[#1e6f3d]"
                  />
                  లాగిన్ అయి ఉంచు (Remember me)
                </label>
                <button
                  type="button"
                  onClick={handleForgot}
                  className="text-sm font-semibold text-[#1e6f3d] hover:underline"
                >
                  పాస్‌వర్డ్ మర్చిపోయారా? (Forgot Password?)
                </button>
              </div>
            )}

            {mode === 'signup' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleForgot}
                  className="text-sm font-semibold text-[#1e6f3d] hover:underline"
                >
                  పాస్‌వర్డ్ మర్చిపోయారా? (Forgot Password?)
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-12 rounded-full bg-[#1e6f3d] text-white font-bold shadow-lg disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
              {mode === 'signup' ? 'ఖాతా సృష్టించండి (Create Account)' : 'లాగిన్ అవ్వండి → (Sign In)'}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs font-semibold text-gray-500">లేదా / OR</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Google */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="w-full h-12 rounded-full bg-white border border-gray-200 text-gray-800 font-bold shadow-sm disabled:opacity-60 inline-flex items-center justify-center gap-3"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Google ద్వారా లాగిన్ (Continue with Google)
          </button>

          {/* Bottom links */}
          <div className="mt-5 flex flex-col items-center gap-2 text-sm">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login')
                setError('')
                setInfo('')
              }}
              className="font-semibold text-[#1e6f3d] hover:underline"
            >
              {mode === 'login' ? 'కొత్త ఖాతా సృష్టించండి (Create New Account)' : 'లాగిన్‌కు తిరిగి వెళ్ళండి (Back to Sign In)'}
            </button>
            <Link href="/" className="font-semibold text-gray-700 hover:underline">
              అతిథిగా చూడండి (Browse as Guest →)
            </Link>
          </div>

          {/* Footer meta */}
          <div className="mt-6 pt-4 border-t border-gray-200 text-center text-xs text-gray-500 space-y-1">
            <p className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              సురక్షితమైనది • Powered by Firebase & Supabase
            </p>
            <p>రైతు సహాయం: 1800-123-4567</p>
          </div>
        </div>
      </div>
    </div>
  )
}
