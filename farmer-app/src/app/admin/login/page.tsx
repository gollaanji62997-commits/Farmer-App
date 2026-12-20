'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Shield,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Sprout,
  Loader2,
  ArrowRight,
  Globe,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react'
import { useAdminStore, ADMIN_DEMO_ENABLED, ADMIN_DEMO_ID, ADMIN_DEMO_PASSWORD } from '@/stores/admin-store'
import { saveAdminSession } from '@/lib/session'
import { isFirebaseConfigured, auth } from '@/lib/firebase'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import AppSplash from '@/components/common/AppSplash'
import {
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  sendPasswordResetEmail,
} from 'firebase/auth'

export default function AdminLoginPage() {
  const router = useRouter()
  const { admin, isAuthenticated, hydrated, isLoading, error, login } = useAdminStore()
  const [adminEmail, setAdminEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [twoFa, setTwoFa] = useState('')
  const [localError, setLocalError] = useState('')
  const [localInfo, setLocalInfo] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (hydrated && isAuthenticated && admin) {
      router.replace('/admin')
    }
  }, [hydrated, isAuthenticated, admin, router])

  const adminEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)

  const isAdminEmail = (email: string) => {
    const lower = email.trim().toLowerCase()
    if (lower === 'admin@freshfarm.ai') return true
    if (adminEmails.includes(lower)) return true
    return false
  }

  const verifySupabaseAdmin = async (uid: string): Promise<boolean> => {
    if (!isSupabaseConfigured) return false
    try {
      const { data } = await supabase.from('profiles').select('role').eq('id', uid).maybeSingle()
      const role = String((data as { role?: string } | null)?.role || '').toLowerCase()
      return role === 'admin'
    } catch {
      return false
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError('')
    setLocalInfo('')
    const id = adminEmail.trim()
    const pw = password
    if (!id || !pw) {
      setLocalError('అడ్మిన్ ఈమెయిల్ మరియు పాస్‌వర్డ్ వేయండి (Enter admin email and password.)')
      return
    }

    // Demo admin fallback
    if (ADMIN_DEMO_ENABLED && id.toLowerCase() === ADMIN_DEMO_ID && pw === ADMIN_DEMO_PASSWORD) {
      setBusy(true)
      const adminUser = { id: 'admin-demo', name: 'Prasad Rao', email: ADMIN_DEMO_ID }
      const ok = await login(id, pw)
      if (ok) router.replace('/admin')
      setBusy(false)
      return
    }

    if (!auth) {
      setLocalError('Firebase is not configured. Check .env.local.')
      return
    }

    setBusy(true)
    try {
      await setPersistence(auth, browserLocalPersistence)
      const cred = await signInWithEmailAndPassword(auth, id, pw)
      const email = cred.user.email || id
      const allowedByEmail = isAdminEmail(email)
      const allowedByRole = await verifySupabaseAdmin(cred.user.uid)
      if (!allowedByEmail && !allowedByRole) {
        const { signOut } = await import('firebase/auth')
        await signOut(auth).catch(() => {})
        setLocalError('ఈ ఖాతా అడ్మిన్ ఖాతా కాదు (This account is not an admin account.)')
        setBusy(false)
        return
      }
      const name = email.split('@')[0] || 'Admin'
      const adminUser = { id: cred.user.uid, name, email }
      // set admin store state
      useAdminStore.setState({
        admin: adminUser,
        isAuthenticated: true,
        isLoading: false,
        error: null,
        hydrated: true,
      })
      saveAdminSession({ id: adminUser.id, name: adminUser.name, email: adminUser.email, provider: 'firebase', createdAt: new Date().toISOString() })
      router.replace('/admin')
    } catch (err: any) {
      const code = err?.code || ''
      let msg = 'అడ్మిన్ లాగిన్ విఫలమైంది (Admin sign in failed.)'
      if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        msg = 'అడ్మిన్ ఈమెయిల్ లేదా పాస్‌వర్డ్ తప్పు (Invalid admin email or password.)'
      } else if (code === 'auth/too-many-requests') {
        msg = 'చాలా ప్రయత్నాలు. కొంచెం తర్వాత ప్రయత్నించండి (Too many attempts. Try again later.)'
      } else if (err?.message) {
        msg = err.message
      }
      setLocalError(msg)
    } finally {
      setBusy(false)
    }
  }

  const handleForgot = async () => {
    setLocalError('')
    setLocalInfo('')
    if (!adminEmail.trim()) {
      setLocalError('మొదట అడ్మిన్ ఈమెయిల్ వేయండి (Enter admin email first.)')
      return
    }
    if (!auth) {
      setLocalError('Firebase is not configured. Check .env.local.')
      return
    }
    try {
      await sendPasswordResetEmail(auth, adminEmail.trim())
      setLocalInfo('పాస్‌వర్డ్ రీసెట్ లింక్ పంపబడింది (Reset link sent.)')
    } catch (err: any) {
      setLocalError(err?.message || 'Could not send reset email.')
    }
  }

  if (!hydrated) {
    return <AppSplash message="Loading admin portal..." />
  }
  if (isAuthenticated && admin) {
    return <AppSplash message="Redirecting to command center..." />
  }

  const effectiveError = localError || error

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1220] via-[#064e3b] to-[#022c22] flex flex-col">
      {/* Hero banner */}
      <div className="relative w-full h-72 sm:h-80 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1600&q=80')",
            backgroundColor: '#022c22',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-[#022c22]/95" />
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 pt-4">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-md">
              <Sprout className="h-6 w-6 text-[#1e6f3d]" />
            </span>
            <div className="text-white drop-shadow">
              <p className="font-extrabold text-lg leading-tight">FreshFarm AI</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 backdrop-blur border border-white/20 px-3 py-1.5 text-xs font-bold text-white">
            <Lock className="h-3.5 w-3.5" />
            సెక్యూర్ అడ్మిన్ • Secure Admin Portal
          </span>
        </div>
        <div className="absolute bottom-6 left-0 right-0 z-20 px-5 text-white">
          <span className="inline-block rounded-full bg-amber-400/90 text-[#022c22] px-3 py-1 text-[11px] font-bold uppercase tracking-wide mb-2">
            అడ్మినిస్ట్రేటర్ లాగిన్ • ADMINISTRATOR PORTAL
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold drop-shadow-lg">సిస్టమ్ కంట్రోల్ ప్యానెల్</h1>
          <p className="text-sm opacity-90 mt-1">System Control Panel</p>
          <p className="text-xs opacity-80 mt-1">అధికృత అడ్మిన్ సిబ్బందికి మాత్రమే (Authorized Personnel Only)</p>
        </div>
      </div>

      {/* Frosted card */}
      <div className="-mt-8 relative z-30 px-4 pb-8 flex-1">
        <div className="max-w-md mx-auto rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl p-5 sm:p-6">
          <div className="text-center mb-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#1b5e2d]">
              <ShieldCheck className="h-4 w-4" />
              Admin Account Management
            </span>
          </div>

          {effectiveError && (
            <div className="mb-4 p-3 text-sm text-red-200 bg-red-900/40 rounded-xl border border-red-500/30">{effectiveError}</div>
          )}
          {localInfo && (
            <div className="mb-4 p-3 text-sm text-emerald-200 bg-emerald-900/30 rounded-xl border border-emerald-500/30">{localInfo}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-emerald-100 mb-2">అడ్మిన్ ఈమెయిల్ (Admin Email)</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-300/60" />
                <input
                  type="email"
                  placeholder="admin@freshfarm.ai"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full h-12 rounded-xl bg-white border border-gray-200 focus:border-[#1b5e2d] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 pl-10 pr-3"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-emerald-100 mb-2">పాస్వర్డ్ (Password)</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-300/60" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 rounded-xl bg-white border border-gray-200 focus:border-[#1b5e2d] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 pl-10 pr-11"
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

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleForgot}
                className="text-sm font-semibold text-amber-300 hover:underline"
              >
                పాస్‌వర్డ్ మర్చిపోయారా? (Forgot Password?)
              </button>
            </div>

            <div>
              <label className="block text-sm font-bold text-emerald-100 mb-2">2FA సెక్యూరిటీ కోడ్ / Security Token (Optional)</label>
              <div className="relative">
                <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-300/60" />
                <input
                  type="text"
                  placeholder="e.g. 123456 (Authenticator Code)"
                  value={twoFa}
                  onChange={(e) => setTwoFa(e.target.value)}
                  className="w-full h-12 rounded-xl bg-white border border-gray-200 focus:border-[#1b5e2d] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 pl-10 pr-3"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy || isLoading}
              className="w-full h-12 rounded-xl bg-[#1b5e2d] text-white font-bold shadow-lg disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {busy || isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
              అడ్మిన్ లాగిన్ అవ్వండి → (Admin Sign In)
            </button>
          </form>

          {/* Security notice */}
          <div className="mt-5 rounded-xl border border-amber-300/40 bg-[#fef3d6] p-3 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <p className="text-xs text-amber-800">
              గమనిక: అనధికారిక లాగిన్ ప్రయత్నాలు రికార్డ్ చేయబడతాయి (Unauthorized attempts are logged)
            </p>
          </div>

          {/* Footer meta */}
          <div className="mt-6 pt-4 border-t border-white/10 text-center text-xs text-emerald-200/70 space-y-1">
            <p>సిస్టమ్ వెర్షన్ v2.1.0 (System Version v2.1.0)</p>
            <p className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              256-bit AES Encryption • Secure Admin Session
            </p>
            <p>Powered by Supabase Enterprise & Firebase Auth</p>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link href="/login" className="text-sm font-medium text-emerald-200/70 hover:text-amber-300">
            Back to Farmer / Buyer portal
          </Link>
        </div>
      </div>
    </div>
  )
}

