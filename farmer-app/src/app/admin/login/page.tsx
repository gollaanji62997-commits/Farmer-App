'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Shield, Mail, ArrowRight, RefreshCw } from 'lucide-react'

function getAllowedAdminEmail(): string {
  const single = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').trim().toLowerCase()
  if (single) return single
  const plural = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || '').trim()
  if (plural) {
    const first = plural.split(',')[0]?.trim().toLowerCase()
    if (first) return first
  }
  return 'admin@freshfarm.ai'
}

export default function AdminLoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [email, setEmail] = useState('')
  const [otpInput, setOtpInput] = useState('')
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    try {
      if (localStorage.getItem('ff_admin_session') === 'true') {
        router.replace('/admin')
      }
    } catch {
      // ignore
    }
  }, [router])

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setError('')
    setInfo('')

    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail) {
      setError('Enter admin email. / Admin email వేయండి.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter a valid email. / చెల్లుబాటు అయ్యే ఇమెయిల్ వేయండి.')
      return
    }

    const allowed = getAllowedAdminEmail()
    if (trimmedEmail !== allowed) {
      setError('Unauthorized admin email. / అనుమతి లేని admin email.')
      return
    }

    setSending(true)
    try {
      const res = await fetch('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, purpose: 'admin_login' }),
      })
      const data = await res.json().catch(() => ({} as any))
      if (!res.ok || !data?.success) {
        setError(data?.error || 'Failed to send OTP. Please try again.')
        return
      }
      setOtpInput('')
      setStep('otp')
      setInfo('OTP sent to admin email. / OTP admin email కి పంపబడింది.')
    } catch {
      setError('Network error. Please try again. / నెట్‌వర్క్ లోపం.')
    } finally {
      setSending(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const trimmed = otpInput.trim()
    if (!/^\d{6}$/.test(trimmed)) {
      setError('Enter the 6-digit OTP. / 6-అంకెల OTP వేయండి.')
      return
    }
    setVerifying(true)
    try {
      const verifyRes = await fetch('/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: trimmed, purpose: 'admin_login' }),
      })
      const verifyData = await verifyRes.json().catch(() => ({} as any))
      if (!verifyRes.ok || !verifyData?.success) {
        setError(verifyData?.error || 'Invalid or expired OTP. / OTP తప్పు లేదా గడువు ముగిసింది.')
        setVerifying(false)
        return
      }
    } catch {
      setError('Network error. / నెట్‌వర్క్ లోపం.')
      setVerifying(false)
      return
    }

    setVerifying(true)
    try {
      const trimmedEmail = email.trim().toLowerCase()
      try {
        localStorage.setItem('ff_admin_session', 'true')
        localStorage.setItem('ff_admin_email', trimmedEmail)
      } catch {
        // ignore storage errors
      }
      router.replace('/admin')
    } finally {
      setVerifying(false)
    }
  }

  const allowedEmail = getAllowedAdminEmail()

  return (
    <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A34A] text-white">
            <Shield className="h-6 w-6" />
          </span>
          <div>
            <p className="text-lg font-extrabold text-gray-900">FreshFarm AI • Admin Portal</p>
            <p className="text-xs text-gray-500">Administrator Login (Email OTP)</p>
          </div>
        </div>

        {step === 'email' ? (
          <form onSubmit={handleSendOtp} className="space-y-4 mt-5">
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">Admin Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={allowedEmail}
                  className="w-full h-12 rounded-xl border border-gray-200 bg-white focus:border-[#16A34A] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 pl-10 pr-3"
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={sending}
              className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold shadow-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <ArrowRight className="h-5 w-5" />
              {sending ? 'Sending OTP...' : 'Send OTP / ఓటీపీ పంపండి'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4 mt-5">
            <p className="text-sm text-gray-600">
              OTP sent to <span className="font-bold">{email.trim().toLowerCase()}</span>
            </p>
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">Enter 6-digit OTP</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit OTP"
                className="w-full h-12 rounded-xl border border-gray-200 bg-white outline-none text-gray-900 px-3 text-center text-lg tracking-widest focus:ring-2 focus:border-[#16A34A] focus:ring-emerald-100"
              />
            </div>

            {info && <p className="text-xs text-emerald-700">{info}</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={verifying}
              className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold shadow-sm inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <ArrowRight className="h-5 w-5" />
              {verifying ? 'Verifying...' : 'Verify & Enter Admin Portal'}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSendOtp()}
                disabled={sending}
                className="inline-flex items-center gap-1 text-sm font-bold text-[#2563EB] hover:underline disabled:opacity-60"
              >
                <RefreshCw className="h-4 w-4" />
                {sending ? 'Sending...' : 'Resend OTP'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('email')
                  setOtpInput('')
                  setError('')
                  setInfo('')
                }}
                className="text-sm font-bold text-gray-500 hover:underline ml-auto"
              >
                Change email
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
