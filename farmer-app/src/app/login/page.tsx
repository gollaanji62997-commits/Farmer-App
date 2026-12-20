'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sprout, Phone, KeyRound, Loader2, Check, ShoppingCart, UserRound } from 'lucide-react'
import { useAuthStore, isSmsGatewayConfigured } from '@/stores/auth-store'
import { useLanguageStore } from '@/stores/useLanguageStore'
import { getHomePath } from '@/lib/auth-routes'
import { saveUserSession, loadUserSession } from '@/lib/session'
import AppSplash from '@/components/common/AppSplash'

type Step = 'details' | 'otp'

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
    sendOtp,
    verifyOtp,
    setUserRole,
    pendingPhone,
  } = useAuthStore()

  const [step, setStep] = useState<Step>('details')
  const [role, setRole] = useState<'FARMER' | 'BUYER'>('FARMER')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [demoMode, setDemoMode] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    initialize()
  }, [initialize])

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

  useEffect(() => {
    if (pendingPhone && !phone) setPhone(pendingPhone)
  }, [pendingPhone, phone])

  const digits = phone.replace(/\D/g, '').slice(-10)

  const toggleLang = () => {
    const next = lang === 'te' ? 'en' : 'te'
    setLang(next)
  }

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (digits.length !== 10) {
      setError('ఫోన్ నంబర్ వేయండి (Enter a valid 10-digit mobile number.)')
      return
    }
    setBusy(true)
    const result = await sendOtp(phone)
    setBusy(false)
    if (!result.success) {
      setError(result.error || 'Could not send OTP.')
      return
    }
    setDemoMode(result.demo)
    if (result.demo) {
      setInfo('Demo mode: use OTP 123456.')
    } else {
      setInfo(`OTP sent to +91 ${digits}`)
    }
    setStep('otp')
  }

  const isProfileComplete = () => {
    try {
      if (window.localStorage.getItem('freshfarm_profile_complete') === 'true') return true
    } catch {
      // ignore
    }
    const stored = loadUserSession()
    if (stored?.profileCompleted) return true
    if (stored?.district && stored?.state && stored?.name && stored.name !== `Farmer ${digits.slice(-4)}`) return true
    if (user && user.name && user.name !== 'User' && user.address) return true
    return false
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const result = await verifyOtp(phone, otp)
    setBusy(false)
    if (!result.success) {
      setError(result.error || 'Invalid OTP.')
      return
    }
    setUserRole(role)
    const stored = loadUserSession()
    if (stored) {
      saveUserSession({ ...stored, role, phone: digits, language: lang })
    }
    let complete = isProfileComplete()
    if (!complete) {
      try {
        complete = window.localStorage.getItem('freshfarm_profile_complete') === 'true'
      } catch {
        complete = false
      }
    }
    const target = complete ? (role === 'BUYER' ? '/buyer' : '/farmer') : '/profile/setup'
    router.replace(target)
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

        {step === 'details' && (
          <form onSubmit={handleSendOtp} className="space-y-5">
            {/* Role selection */}
            <div>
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

            {/* Phone input */}
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">
                మొబైల్ ఫోన్ నంబర్ (Mobile Phone Number)
              </label>
              <div className="flex items-center gap-2">
                <span className="flex h-12 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm font-semibold text-gray-700">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="ఫోన్ నంబర్ వేయండి (Enter Phone Number)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="flex-1 h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy || digits.length !== 10}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#15803D] to-[#0D9488] text-white font-bold shadow-lg border-2 border-amber-300/60 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              OTP పంపండి (Send OTP)
            </button>

            {!isSmsGatewayConfigured() && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Demo mode: OTP is 123456.
              </div>
            )}
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="text-center">
              <h2 className="text-lg font-bold text-gray-900">OTP వెరిఫికేషన్</h2>
              <p className="text-sm text-gray-500 mt-1">Enter the 6-digit code sent to +91 {digits}</p>
            </div>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="• • • • • •"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full h-14 rounded-xl border border-gray-200 text-center text-2xl tracking-[0.5em] font-bold focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900"
            />

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => { setStep('details'); setOtp(''); setError(''); setInfo('') }}
                className="text-[#15803D] font-semibold hover:underline"
              >
                Change number
              </button>
              <button
                type="button"
                onClick={async () => {
                  setBusy(true)
                  const result = await sendOtp(phone)
                  setBusy(false)
                  if (result.success) {
                    setInfo(result.demo ? 'Demo mode: OTP is 123456.' : `OTP sent to +91 ${digits}`)
                  } else {
                    setError(result.error || 'Could not send OTP.')
                  }
                }}
                className="text-gray-500 hover:text-[#15803D] font-medium"
                disabled={busy}
              >
                Resend OTP
              </button>
            </div>

            <button
              type="submit"
              disabled={busy || otp.length !== 6}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#15803D] to-[#0D9488] text-white font-bold shadow-lg border-2 border-amber-300/60 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <KeyRound className="h-5 w-5" />}
              {busy ? 'Verifying...' : 'వెరిఫై చేయండి (Verify OTP)'}
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-xs text-gray-400">
          నమ్మకమైన, సులువైన నేరుగా అమ్మకం
        </div>
      </div>
    </div>
  )
}

