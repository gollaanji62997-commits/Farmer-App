'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Sprout, Phone, KeyRound, Loader2, ArrowRight, ShieldCheck, UserRound, ShoppingCart, MapPin } from 'lucide-react'
import { useAuthStore, isSmsGatewayConfigured } from '@/stores/auth-store'
import { useLanguageStore } from '@/stores/useLanguageStore'
import { getHomePath } from '@/lib/auth-routes'
import { saveUserSession, loadUserSession } from '@/lib/session'
import AppSplash from '@/components/common/AppSplash'

type Step = 'details' | 'otp'

export default function LoginPage() {
  const router = useRouter()
  const t = useLanguageStore((s) => s.t)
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
    updateProfile,
    pendingPhone,
  } = useAuthStore()

  const [quickLogin, setQuickLogin] = useState(false)
  const [step, setStep] = useState<Step>('details')
  const [fullName, setFullName] = useState('')
  const [village, setVillage] = useState('')
  const [district, setDistrict] = useState('')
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
      router.replace(getHomePath(user.role))
    }
  }, [hydrated, initialized, initializing, isAuthenticated, user, router])

  useEffect(() => {
    if (pendingPhone && !phone) setPhone(pendingPhone)
  }, [pendingPhone, phone])

  const digits = phone.replace(/\D/g, '').slice(-10)

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (!quickLogin) {
      if (!fullName.trim()) {
        setError('Please enter your full name.')
        return
      }
      if (!village.trim()) {
        setError('Please enter your village or town.')
        return
      }
      if (!district.trim()) {
        setError('Please enter your district.')
        return
      }
    }
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.')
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
    if (!quickLogin) {
      setUserRole(role)
      updateProfile({ name: fullName.trim(), address: `${village.trim()}, ${district.trim()}` })
      const stored = loadUserSession()
      if (stored) {
        saveUserSession({
          ...stored,
          name: fullName.trim(),
          phone: digits,
          role,
          village: village.trim(),
          district: district.trim(),
          language: lang,
        })
      }
    } else {
      const stored = loadUserSession()
      if (stored) {
        saveUserSession({ ...stored, language: lang })
      }
    }
    const hasLanguage = typeof window !== 'undefined' && window.localStorage.getItem('freshfarm_language')
    router.replace(hasLanguage ? getHomePath(role) : '/language')
  }

  if (!hydrated || !initialized || initializing) {
    return <AppSplash message="Loading FreshFarm AI..." />
  }
  if (isAuthenticated && user) {
    return <AppSplash message="Loading FreshFarm AI..." />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F766E] via-[#15803D] to-[#D97706] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-72 h-72 bg-amber-300/20 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-3">
            <div className="bg-white/20 backdrop-blur-sm p-3 rounded-2xl text-white shadow-lg">
              <Sprout className="h-8 w-8" />
            </div>
            <span className="text-3xl font-bold text-white tracking-tight">FreshFarm AI</span>
          </div>
          <p className="text-white/80 mt-2 text-sm">Welcome, farmer. Register in one minute.</p>
        </div>

        <div className="bg-white/95 backdrop-blur-xl border border-white/40 rounded-3xl shadow-2xl p-6">
          {error && (
            <div className="mb-4 p-3 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100">{error}</div>
          )}
          {info && (
            <div className="mb-4 p-3 text-sm text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-100">{info}</div>
          )}

          {step === 'details' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="text-center">
                <h2 className="text-xl font-bold text-gray-900">{quickLogin ? 'Quick Mobile Login' : 'Create your account'}</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {quickLogin ? 'Enter your mobile number to continue.' : 'Tell us about yourself and your farm.'}
                </p>
              </div>

              {!quickLogin && (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Full Name</label>
                    <div className="relative">
                      <UserRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="e.g. Ramesh Reddy"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full pl-10 h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Village / Town</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="e.g. Madanapalle"
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        className="w-full pl-10 h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">District</label>
                    <input
                      type="text"
                      placeholder="e.g. Annamayya"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 px-3"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">I am a</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['FARMER', 'BUYER'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRole(r)}
                          className={`h-12 rounded-xl border font-semibold transition ${
                            role === r
                              ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                              : 'border-gray-200 bg-white text-gray-600'
                          }`}
                        >
                          {r === 'FARMER' ? '🧑‍🌾 Farmer' : '🛒 Buyer'}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Mobile Number (+91)</label>
                <div className="flex items-center gap-2">
                  <span className="flex h-12 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm font-semibold text-gray-700">
                    +91
                  </span>
                  <div className="relative flex-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="w-full pl-10 h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy || digits.length !== 10}
                    className="h-12 px-4 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0D9488] text-white font-semibold shadow-lg disabled:opacity-60 inline-flex items-center gap-2"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                    Send OTP
                  </button>
                </div>
              </div>

              {!isSmsGatewayConfigured() && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <ShieldCheck className="inline h-3.5 w-3.5 mr-1" />
                  Demo mode: OTP is 123456.
                </div>
              )}

              <div className="text-center text-sm text-gray-500">
                {quickLogin ? (
                  <button type="button" onClick={() => setQuickLogin(false)} className="text-[#15803D] font-semibold hover:underline">
                    Need to register? Create account
                  </button>
                ) : (
                  <button type="button" onClick={() => setQuickLogin(true)} className="text-[#15803D] font-semibold hover:underline">
                    Already registered? Quick Mobile Login
                  </button>
                )}
              </div>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="text-center">
                <h2 className="text-xl font-bold text-gray-900">Verify OTP</h2>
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
                required
              />

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('details')
                    setOtp('')
                    setError('')
                    setInfo('')
                  }}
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
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0D9488] text-white font-semibold shadow-lg disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <KeyRound className="h-5 w-5" />}
                {busy ? 'Verifying...' : 'Verify & Continue'}
              </button>
            </form>
          )}
        </div>

        <div className="mt-4 text-center">
          <Link href="/language" className="text-sm font-medium text-white/90 hover:text-white">
            Change language
          </Link>
        </div>
      </div>
    </div>
  )
}