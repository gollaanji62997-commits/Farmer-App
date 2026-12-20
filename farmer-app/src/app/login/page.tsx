'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sprout, Eye, EyeOff, Loader2, Check } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { useLanguageStore } from '@/stores/useLanguageStore'
import { useUserStore } from '@/stores/useUserStore'
import { saveUserSession, loadUserSession } from '@/lib/session'
import { isFirebaseConfigured, auth } from '@/lib/firebase'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged,
} from 'firebase/auth'
import { switchCartUser } from '@/stores/cart-store'
import AppSplash from '@/components/common/AppSplash'

type Mode = 'signup' | 'login'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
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
  } = useAuthStore()
  const setAppRole = useUserStore((s) => s.setRole)

  const [mode, setMode] = useState<Mode>('login')
  const [role, setRole] = useState<'FARMER' | 'BUYER'>('FARMER')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const redirectingRef = useRef(false)

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    if (!auth) return
    setPersistence(auth, browserLocalPersistence).catch((e) => {
      console.error('[login] setPersistence failed:', e?.code, e?.message, e)
    })
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser || redirectingRef.current) return
      redirectingRef.current = true
      try {
        const stored = loadUserSession()
        const userRole: 'FARMER' | 'BUYER' =
          stored?.role === 'BUYER' ? 'BUYER' : (role === 'BUYER' ? 'BUYER' : 'FARMER')
        await completeLogin(fbUser.uid, fbUser.email || email, userRole, stored)
      } catch (e: any) {
        console.error('[login] onAuthStateChanged redirect failed:', e?.code, e?.message, e)
        redirectingRef.current = false
      }
    })
    return () => unsub()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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

  const toggleLang = () => {
    const next = lang === 'te' ? 'en' : 'te'
    setLang(next)
  }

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

  const completeLogin = async (
    uid: string,
    userEmail: string,
    userRole: 'FARMER' | 'BUYER',
    stored: ReturnType<typeof loadUserSession>,
  ) => {
    setUserRole(userRole)
    const name =
      stored?.name && stored.name !== 'User' ? stored.name : (userEmail.split('@')[0] || 'User')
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

  const validate = (): string | null => {
    if (!EMAIL_RE.test(email.trim())) {
      return 'సరైన ఈమెయిల్ వేయండి (Enter a valid email address.)'
    }
    if (password.length < 6) {
      return 'పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి (Password must be at least 6 characters.)'
    }
    if (mode === 'signup' && password !== confirmPassword) {
      return 'పాస్‌వర్డ్‌లు సరిపోలలేదు (Passwords do not match.)'
    }
    return null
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
      default:
        return err?.message || 'ఏదో తప్పు జరిగింది (Something went wrong. Try again.)'
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    const v = validate()
    if (v) {
      setError(v)
      return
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
        await completeLogin(cred.user.uid, cred.user.email || email.trim(), role, null)
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
        const stored = loadUserSession()
        const userRole: 'FARMER' | 'BUYER' =
          stored?.role === 'BUYER' ? 'BUYER' : 'FARMER'
        await completeLogin(cred.user.uid, cred.user.email || email.trim(), userRole, stored)
      }
    } catch (err: any) {
      redirectingRef.current = false
      console.error('[login] auth error:', err?.code, err?.message, err)
      setError(mapFirebaseError(err))
    } finally {
      setBusy(false)
    }
  }

  if (!hydrated || !initialized || initializing) {
    return <AppSplash message="Loading FreshFarm AI..." />
  }
  if (isAuthenticated && user) {
    return <AppSplash message="Loading FreshFarm AI..." />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-emerald-50 to-amber-50 flex flex-col px-5 py-6 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-amber-200/30 rounded-full blur-3xl" />
      </div>

      {/* Top bar */}
      <div className="relative z-10 flex justify-end mb-4">
        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white/90 px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-sm"
        >
          <span className={lang === 'te' ? 'text-emerald-700' : 'text-gray-400'}>తెలుగు</span>
          <span className="text-gray-300">/</span>
          <span className={lang === 'en' ? 'text-emerald-700' : 'text-gray-400'}>EN</span>
        </button>
      </div>

      {/* Header */}
      <div className="relative z-10 text-center mb-6">
        <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-to-br from-[#15803D] to-[#0D9488] text-white shadow-lg shadow-emerald-900/20 mb-3">
          <Sprout className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">FreshFarm AI</h1>
        <p className="text-sm text-gray-500 mt-1">రైతు - వ్యాపారి నేరుగా అమ్మకాలు</p>
      </div>

      <div className="relative z-10 w-full max-w-md mx-auto flex-1 flex flex-col">
        {error && (
          <div className="mb-4 p-3 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100">{error}</div>
        )}
        {info && (
          <div className="mb-4 p-3 text-sm text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-100">{info}</div>
        )}

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 mb-5">
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(''); setInfo('') }}
            className={`h-11 rounded-xl font-bold text-sm transition ${
              mode === 'signup'
                ? 'bg-gradient-to-r from-[#15803D] to-[#0D9488] text-white shadow'
                : 'bg-white border border-gray-200 text-gray-600'
            }`}
          >
            ఖాతా సృష్టించండి (Sign Up)
          </button>
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); setInfo('') }}
            className={`h-11 rounded-xl font-bold text-sm transition ${
              mode === 'login'
                ? 'bg-gradient-to-r from-[#15803D] to-[#0D9488] text-white shadow'
                : 'bg-white border border-gray-200 text-gray-600'
            }`}
          >
            లాగిన్ అవ్వండి (Log In)
          </button>
        </div>

        {mode === 'signup' && (
          <div className="mb-5">
            <p className="text-sm font-bold text-gray-800 mb-3">మీరు ఎవరు? (Who are you?)</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('FARMER')}
                className={`relative rounded-2xl border-2 p-4 text-center transition ${role === 'FARMER' ? 'border-[#15803D] bg-emerald-50' : 'border-gray-200 bg-white'}`}
              >
                {role === 'FARMER' && (
                  <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#15803D] text-white">
                    <Check className="h-4 w-4" />
                  </span>
                )}
                <div className="text-3xl mb-2">🧑‍🌾</div>
                <p className="font-bold text-gray-900">రైతు (Farmer)</p>
                <p className="text-xs text-gray-500 mt-1">పంట అమ్మండి (Sell Crop)</p>
              </button>
              <button
                type="button"
                onClick={() => setRole('BUYER')}
                className={`relative rounded-2xl border-2 p-4 text-center transition ${role === 'BUYER' ? 'border-[#15803D] bg-emerald-50' : 'border-gray-200 bg-white'}`}
              >
                {role === 'BUYER' && (
                  <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#15803D] text-white">
                    <Check className="h-4 w-4" />
                  </span>
                )}
                <div className="text-3xl mb-2">🛒</div>
                <p className="font-bold text-gray-900">బయర్ (Buyer)</p>
                <p className="text-xs text-gray-500 mt-1">పంట కొనండి (Buy Crop)</p>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-2">
              ఈమెయిల్ (Email Address)
            </label>
            <input
              type="email"
              placeholder="మీ ఈమెయిల్ ఎంటర్ చేయండి (Enter your email)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-800 mb-2">
              పాస్‌వర్డ్ (Password)
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="పాస్‌వర్డ్ (Password)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3 pr-11"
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
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">
                కన్ఫర్మ్ పాస్‌వర్డ్ (Confirm Password)
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  placeholder="మరోసారి పాస్‌వర్డ్ ఎంటర్ చేయండి (Confirm Password)"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#15803D] to-[#0D9488] text-white font-bold shadow-lg border-2 border-amber-300/60 disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            {mode === 'signup' ? 'ఖాతా సృష్టించండి (Create Account)' : 'లాగిన్ అవ్వండి (Log In)'}
          </button>
        </form>

        <div className="mt-4 text-center text-sm">
          {mode === 'signup' ? (
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setInfo('') }}
              className="text-[#15803D] font-semibold hover:underline"
            >
              ఇప్పటికే ఖాతా ఉందా? లాగిన్ అవ్వండి (Already have an account? Log In)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(''); setInfo('') }}
              className="text-[#15803D] font-semibold hover:underline"
            >
              కొత్త ఖాతా కావాలా? ఖాతా సృష్టించండి (Don't have an account? Sign Up)
            </button>
          )}
        </div>

        {!isFirebaseConfigured && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            Firebase is not configured. Check .env.local.
          </div>
        )}

        <div className="mt-6 text-center text-xs text-gray-400">
          నమ్మకమైన, సులువైన నేరుగా అమ్మకం
        </div>
      </div>
    </div>
  )
}
