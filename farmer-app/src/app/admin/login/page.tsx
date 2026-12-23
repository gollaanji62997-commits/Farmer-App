'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Shield, Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react'

const DEMO_EMAIL = 'admin@freshfarm.ai'
const DEMO_PASSWORD = 'మీకు-నచ్చిన-పాస్వర్డ్'

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    try {
      if (localStorage.getItem('ff_admin_session') === 'true') {
        router.replace('/admin')
      }
    } catch {
      // ignore
    }
  }, [router])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const trimmedEmail = email.trim().toLowerCase()

    if (!trimmedEmail) {
      setError('Enter email / Admin ID.')
      return
    }
    if (!password) {
      setError('Enter password.')
      return
    }

    const trimmedPassword = password.trim()

    if (trimmedEmail === DEMO_EMAIL && trimmedPassword === DEMO_PASSWORD) {
      try {
        localStorage.setItem('ff_admin_session', 'true')
        localStorage.setItem('ff_admin_email', trimmedEmail)
      } catch {
        // ignore storage errors
      }
      router.replace('/admin')
    } else {
      setError('Invalid email or password.')
    }
  }

  const fillDemo = () => {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
  }

  return (
    <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A34A] text-white">
            <Shield className="h-6 w-6" />
          </span>
          <div>
            <p className="text-lg font-extrabold text-gray-900">FreshFarm AI • Admin Portal</p>
            <p className="text-xs text-gray-500">Administrator Login</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-5">
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-2">Email / Admin ID</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@freshfarm.ai"
                className="w-full h-12 rounded-xl border border-gray-200 bg-white focus:border-[#16A34A] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 pl-10 pr-3"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-800 mb-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-12 rounded-xl border border-gray-200 bg-white focus:border-[#16A34A] focus:ring-2 focus:ring-emerald-100 outline-none text-gray-900 pl-10 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold shadow-sm inline-flex items-center justify-center gap-2"
          >
            <ArrowRight className="h-5 w-5" />
            Login / ప్రవేశించండి
          </button>
        </form>

        <div className="mt-4 rounded-xl bg-gray-50 border border-gray-100 p-3 text-center">
          <p className="text-xs text-gray-600">
            Demo credentials: <span className="font-bold">admin@freshfarm.ai</span> / <span className="font-bold">మీకు-నచ్చిన-పాస్వర్డ్</span>
          </p>
          <button
            type="button"
            onClick={fillDemo}
            className="mt-2 h-9 px-4 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
          >
            Use demo credentials
          </button>
        </div>
      </div>
    </div>
  )
}