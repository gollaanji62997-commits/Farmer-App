'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Sprout, Phone, KeyRound, Loader2, ArrowRight, ShieldCheck, UserRound, ShoppingCart } from 'lucide-react'
import { useAuthStore, isSmsGatewayConfigured } from '@/stores/auth-store'
import { useLanguageStore } from '@/stores/useLanguageStore'
import { getHomePath } from '@/lib/auth-routes'
import AppSplash from '@/components/common/AppSplash'

type Step = 'phone' | 'otp' | 'role'

export default function LoginPage() {
  const router = useRouter()
  const t = useLanguageStore((s) => s.t)
  const lang = useLanguageStore((s) => s.lang)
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

  const [step, setStep] = useState<Step>('phone')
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

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    const result = await sendOtp(phone)
    setBusy(false)
    if (!result.success) {
      setError(result.error || t('invalidMobile'))
      return
    }
    setDemoMode(result.demo)
    if (result.demo) {
      setInfo(t('demoOtpHint'))
    } else {
      setInfo(`${t('otpSubtitle')} +91 ${phone.replace(/\D/g, '').slice(-10)}`)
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
      setError(result.error || t('invalidOtp'))
      return
    }
    setStep('role')
  }

  const handleRole = (role: 'FARMER' | 'BUYER') => {
    setUserRole(role)
    const hasLanguage = typeof window !== 'undefined' && window.localStorage.getItem('freshfarm_language')
    router.replace(hasLanguage ? getHomePath(role) : '/language')
  }

  if (!hydrated || !initialized || initializing) {
    return <AppSplash message={t('loading')} />
  }
  if (isAuthenticated && user) {
    return <AppSplash message={t('loading')} />
  }

  const digits = phone.replace(/\D/g, '').slice(-10)

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ECFDF5] via-[#F7FEE7] to-[#FFFBEB] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-72 h-72 bg-emerald-300/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-72 h-72 bg-amber-300/20 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3">
            <div className="bg-gradient-to-br from-[#15803D] to-[#0D9488] p-3 rounded-2xl text-white shadow-lg shadow-emerald-900/20">
              <Sprout className="h-8 w-8" />
            </div>
            <span className="text-3xl font-bold text-gray-900 tracking-tight">FreshFarm AI</span>
          </div>
          <p className="text-gray-500 mt-2 text-sm">{t('tagline')}</p>
        </div>

        <div className="bg-white/95 backdrop-blur-xl border border-emerald-100 rounded-3xl shadow-[0_10px_35px_rgba(21,128,61,0.08)] p-6">
          {/* Step indicator */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {['phone', 'otp', 'role'].map((s, index) => {
              const active = step === s
              const done = ['phone', 'otp', 'role'].indexOf(step) > index
              return (
                <div key={s} className="flex items-center gap-2">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                      done
                        ? 'bg-[#15803D] text-white'
                        : active
                        ? 'bg-gradient-to-br from-[#15803D] to-[#D97706] text-white'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {done ? '✓' : index + 1}
                  </span>
                  {index < 2 && <span className={`h-0.5 w-8 rounded ${done ? 'bg-[#15803D]' : 'bg-gray-200'}`} />}
                </div>
              )
            })}
          </div>

          {error && (
            <div className="mb-4 p-3 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100">{error}</div>
          )}
          {info && (
            <div className="mb-4 p-3 text-sm text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-100">{info}</div>
          )}

          {step === 'phone' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="text-center">
                <h2 className="text-xl font-bold text-gray-900">{t('loginTitle')}</h2>
                <p className="text-sm text-gray-500 mt-1">{t('loginSubtitle')}</p>
              </div>

              <div className="space-y-2">
                <label htmlFor="phone" className="text-sm font-medium text-gray-700">{t('mobileNumber')}</label>
                <div className="flex items-center gap-2">
                  <span className="flex h-12 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm font-semibold text-gray-700">
                    +91
                  </span>
                  <div className="relative flex-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder={t('mobilePlaceholder')}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="w-full pl-10 h-12 rounded-xl border border-gray-200 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900"
                      required
                    />
                  </div>
                </div>
              </div>

              {!isSmsGatewayConfigured() && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <ShieldCheck className="inline h-3.5 w-3.5 mr-1" />
                  {t('demoOtpHint')}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || digits.length !== 10}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0D9488] text-white font-semibold shadow-lg shadow-emerald-900/20 transition hover:shadow-xl active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
                {busy ? t('loading') : t('sendOtp')}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="text-center">
                <h2 className="text-xl font-bold text-gray-900">{t('otpTitle')}</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {t('otpSubtitle')} +91 {digits}
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="otp" className="text-sm font-medium text-gray-700">OTP</label>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="• • • • • •"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full h-14 rounded-xl border border-gray-200 text-center text-2xl tracking-[0.5em] font-bold focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900"
                  required
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone')
                    setOtp('')
                    setError('')
                    setInfo('')
                  }}
                  className="text-[#15803D] font-semibold hover:underline"
                >
                  {t('changeNumber')}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setBusy(true)
                    const result = await sendOtp(phone)
                    setBusy(false)
                    if (result.success) {
                      setInfo(result.demo ? t('demoOtpHint') : `${t('otpSubtitle')} +91 ${digits}`)
                    } else {
                      setError(result.error || t('invalidMobile'))
                    }
                  }}
                  className="text-gray-500 hover:text-[#15803D] font-medium"
                  disabled={busy}
                >
                  {t('resendOtp')}
                </button>
              </div>

              <button
                type="submit"
                disabled={busy || otp.length !== 6}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#15803D] to-[#0D9488] text-white font-semibold shadow-lg shadow-emerald-900/20 transition hover:shadow-xl active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <KeyRound className="h-5 w-5" />}
                {busy ? t('loading') : t('verifyOtp')}
              </button>
            </form>
          )}

          {step === 'role' && (
            <div className="space-y-4">
              <div className="text-center">
                <h2 className="text-xl font-bold text-gray-900">{t('chooseRoleTitle')}</h2>
                <p className="text-sm text-gray-500 mt-1">{t('chooseRoleSubtitle')}</p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  onClick={() => handleRole('FARMER')}
                  className="group flex items-center gap-4 rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-white p-4 text-left transition hover:border-[#15803D] hover:shadow-md active:scale-[0.99]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm">
                    <UserRound className="h-6 w-6" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-base font-bold text-gray-900">{t('proceedAsFarmer')}</span>
                    <span className="block text-xs text-gray-500">{t('farmerDesc')}</span>
                  </span>
                  <ArrowRight className="h-5 w-5 text-gray-300 group-hover:text-[#15803D]" />
                </button>

                <button
                  type="button"
                  onClick={() => handleRole('BUYER')}
                  className="group flex items-center gap-4 rounded-2xl border border-amber-100 bg-gradient-to-r from-amber-50 to-white p-4 text-left transition hover:border-[#D97706] hover:shadow-md active:scale-[0.99]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#D97706] text-white shadow-sm">
                    <ShoppingCart className="h-6 w-6" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-base font-bold text-gray-900">{t('proceedAsBuyer')}</span>
                    <span className="block text-xs text-gray-500">{t('buyerDesc')}</span>
                  </span>
                  <ArrowRight className="h-5 w-5 text-gray-300 group-hover:text-[#D97706]" />
                </button>
              </div>

              <p className="text-center text-[11px] text-gray-400">
                {t('adminPortal')}?{' '}
                <Link href="/admin/login" className="font-semibold text-gray-600 hover:text-[#15803D] underline">
                  {t('adminPortal')}
                </Link>
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link href="/language" className="text-sm font-medium text-gray-500 hover:text-[#15803D]">
            {t('changeLanguage')}
          </Link>
        </div>
      </div>
    </div>
  )
}
