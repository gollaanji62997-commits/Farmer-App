'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/stores/auth-store'
import { useI18nStore } from '@/stores/i18n-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Sprout, Mail, Lock, Loader2, Eye, EyeOff } from 'lucide-react'
import { seedFarmer as demoFarmer, seedBuyer as demoBuyer, seedBuyer2 as demoAdmin } from '@/stores/app-data-store'
import { UserRole } from '@/types'

export default function LoginPage() {
  const router = useRouter()
  const { login, isLoading, user } = useAuthStore()
  const t = useI18nStore((s) => s.t)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    startTransition(async () => {
      const success = await login(email, password)
      if (success) {
        const u = useAuthStore.getState().user
        const role = u?.role?.toLowerCase()
        if (role === 'farmer') {
          router.push('/farmer/dashboard')
        } else if (role === 'buyer') {
          router.push('/buyer/marketplace')
        } else if (role === 'admin') {
          router.push('/admin/dashboard')
        } else {
          setError(t('invalidEmailOrPassword'))
        }
      } else {
        setError(t('invalidEmailOrPassword'))
      }
    })
  }

  const handleDemoLogin = (demoEmail: string, role: UserRole) => {
    startTransition(async () => {
      setEmail(demoEmail)
      setPassword(role === 'ADMIN' ? 'admin123' : 'demo123')
      const success = await login(demoEmail, role === 'ADMIN' ? 'admin123' : 'demo123')
      if (success) {
        const u = useAuthStore.getState().user
        const userRole = u?.role?.toLowerCase()
        if (userRole === 'farmer') {
          router.push('/farmer/dashboard')
        } else if (userRole === 'buyer') {
          router.push('/buyer/marketplace')
        } else if (userRole === 'admin') {
          router.push('/admin/dashboard')
        } else {
          setError(t('invalidEmailOrPassword'))
        }
      } else {
        setError(t('invalidEmailOrPassword'))
      }
    })
  }

  const handleGoogleLogin = () => {
    setError(t('googleLoginComingSoon'))
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-farmer-900 via-farmer-800 to-green-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-green-500/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-green-400/5 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* App name + language note */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="bg-white/10 backdrop-blur-sm p-3 rounded-2xl border border-white/20">
              <Sprout className="h-8 w-8 text-green-400" />
            </div>
            <span className="text-3xl font-bold text-white tracking-tight">{t('appName')}</span>
          </Link>
          <p className="text-green-200/70 mt-2 text-sm">{t('localFarmerMarketplace')}</p>
        </div>

        <Card className="bg-white/95 backdrop-blur-xl border-0 shadow-2xl shadow-black/20 rounded-2xl">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-2xl font-bold text-gray-900">{t('welcomeBack')}</CardTitle>
            <p className="text-gray-500 text-sm">{t('signInToYourAccount')}</p>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100">
                  {error}
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-gray-700">{t('email')} / {t('mobileNumber')}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    type="text"
                    placeholder="Enter your email or mobile number"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-12 rounded-xl border-gray-200 focus:border-farmer-500 focus:ring-farmer-500/20"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-sm font-medium text-gray-700">{t('password')}</Label>
                  <Link href="/forgot-password" className="text-sm text-farmer-600 hover:text-farmer-700 hover:underline">
                    {t('forgotPassword')}
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10 h-12 rounded-xl border-gray-200 focus:border-farmer-500 focus:ring-farmer-500/20"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 bg-farmer-800 hover:bg-farmer-900 text-white rounded-xl font-semibold text-base shadow-lg shadow-farmer-800/25 transition-all hover:shadow-xl hover:shadow-farmer-800/30 active:scale-[0.98]"
                disabled={isLoading || isPending}
              >
                {isLoading || isPending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    {t('signingIn')}
                  </>
                ) : (
                  t('login')
                )}
              </Button>
            </form>

            {/* OR Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-4 text-sm text-gray-400 uppercase tracking-wider">OR</span>
              </div>
            </div>

            {/* Google Login */}
            <Button
              variant="outline"
              className="w-full h-12 rounded-xl border-gray-200 hover:bg-gray-50 font-medium text-gray-700 transition-all"
              onClick={handleGoogleLogin}
              type="button"
            >
              <svg className="h-5 w-5 mr-3" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              {t('loginWithGoogle')}
            </Button>

            {/* Demo Accounts */}
            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-3 text-gray-400 tracking-wider">{t('quickDemoAccess')}</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDemoLogin(demoFarmer.email, demoFarmer.role)}
                  className="text-xs h-10 rounded-xl border-gray-200 hover:bg-farmer-50 hover:border-farmer-300 transition-all"
                  disabled={isLoading || isPending}
                >
                  {demoFarmer.name} — {demoFarmer.role} ({demoFarmer.email})
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDemoLogin(demoBuyer.email, demoBuyer.role)}
                  className="text-xs h-10 rounded-xl border-gray-200 hover:bg-farmer-50 hover:border-farmer-300 transition-all"
                  disabled={isLoading || isPending}
                >
                  {demoBuyer.name} — {demoBuyer.role} ({demoBuyer.email})
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDemoLogin(demoAdmin.email, demoAdmin.role)}
                  className="text-xs h-10 rounded-xl border-gray-200 hover:bg-farmer-50 hover:border-farmer-300 transition-all"
                  disabled={isLoading || isPending}
                >
                  {demoAdmin.name} — {demoAdmin.role} ({demoAdmin.email})
                </Button>
              </div>
            </div>
          </CardContent>
          <CardFooter className="justify-center pb-6">
            <p className="text-sm text-gray-500">
              {t('dontHaveAccount')} {' '}
              <Link href="/register" className="text-farmer-600 hover:text-farmer-700 hover:underline font-semibold">
                {t('register')}
              </Link>
            </p>
          </CardFooter>
        </Card>

        {/* Language switcher */}
        <div className="mt-6 flex justify-center">
          <LanguageSwitcherInline />
        </div>
      </div>
    </div>
  )
}

function LanguageSwitcherInline() {
  const { t, setLang } = useI18nStore()
  const currentLang = useI18nStore((s) => s.lang)

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-gray-500">{t('language')}:</span>
      <button
        className={`px-3 py-1.5 rounded-full font-medium transition-colors ${currentLang === 'en' ? 'bg-farmer-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
        onClick={() => setLang('en')}
        aria-pressed={currentLang === 'en'}
      >
        EN
      </button>
      <button
        className={`px-3 py-1.5 rounded-full font-medium transition-colors ${currentLang === 'te' ? 'bg-farmer-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
        onClick={() => setLang('te')}
        aria-pressed={currentLang === 'te'}
      >
        తెలుగు
      </button>
    </div>
  )
}