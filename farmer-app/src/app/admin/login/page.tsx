'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Shield, Lock, User, Loader2, ArrowRight } from 'lucide-react'
import { useAdminStore, ADMIN_DEMO_ENABLED, ADMIN_DEMO_ID, ADMIN_DEMO_PASSWORD } from '@/stores/admin-store'
import AppSplash from '@/components/common/AppSplash'

export default function AdminLoginPage() {
  const router = useRouter()
  const { admin, isAuthenticated, hydrated, isLoading, error, login } = useAdminStore()
  const [adminId, setAdminId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    if (hydrated && isAuthenticated && admin) {
      router.replace('/admin')
    }
  }, [hydrated, isAuthenticated, admin, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const ok = await login(adminId, password)
    if (ok) router.replace('/admin')
  }

  if (!hydrated) {
    return <AppSplash message="Loading admin portal..." />
  }
  if (isAuthenticated && admin) {
    return <AppSplash message="Redirecting to command center..." />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#022c22] via-[#064e3b] to-[#0b1220] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3">
            <div className="bg-gradient-to-br from-amber-400 to-amber-600 p-3 rounded-2xl text-[#022c22] shadow-lg shadow-amber-900/30">
              <Shield className="h-8 w-8" />
            </div>
            <div className="text-left">
              <p className="text-2xl font-bold text-white tracking-tight">FreshFarm AI</p>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">Command Center</p>
            </div>
          </div>
          <p className="text-emerald-200/70 mt-3 text-sm">Restricted admin access. Authorized personnel only.</p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-amber-400/20 rounded-3xl shadow-2xl shadow-black/40 p-6">
          <div className="text-center mb-6">
            <h1 className="text-xl font-bold text-white">Admin Sign In</h1>
            <p className="text-sm text-emerald-200/70 mt-1">Use your Admin ID and password.</p>
          </div>

          {error && (
            <div className="mb-4 p-3 text-sm text-red-200 bg-red-900/30 rounded-xl border border-red-500/30">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="adminId" className="text-sm font-medium text-emerald-100">Admin ID / Email</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-300/60" />
                <input
                  id="adminId"
                  type="text"
                  placeholder="admin@freshfarm.ai"
                  value={adminId}
                  onChange={(e) => setAdminId(e.target.value)}
                  className="w-full pl-10 h-12 rounded-xl bg-white/5 border border-emerald-400/20 text-white placeholder:text-emerald-200/40 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 outline-none"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="adminPassword" className="text-sm font-medium text-emerald-100">Password / PIN</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-300/60" />
                <input
                  id="adminPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 h-12 rounded-xl bg-white/5 border border-emerald-400/20 text-white placeholder:text-emerald-200/40 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-300/60 hover:text-emerald-200"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 text-[#022c22] font-bold shadow-lg shadow-amber-900/30 transition hover:shadow-xl active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
              {isLoading ? 'Signing in...' : 'Enter Command Center'}
            </button>
          </form>

          {ADMIN_DEMO_ENABLED && (
            <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <p className="font-semibold text-amber-300">Demo admin credentials</p>
              <p className="mt-1 font-mono">ID: {ADMIN_DEMO_ID}</p>
              <p className="font-mono">Password: {ADMIN_DEMO_PASSWORD}</p>
            </div>
          )}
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
