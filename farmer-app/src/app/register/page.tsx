'use client'

import { useState, useEffect, useRef, Suspense, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/stores/auth-store'
import { useI18nStore } from '@/stores/i18n-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Sprout, Mail, Lock, User, Loader2, Phone, Eye, EyeOff, ChevronDown } from 'lucide-react'
import { UserRole } from '@/types'

function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { register, isLoading } = useAuthStore()
  const t = useI18nStore((s) => s.t)
  const lang = useI18nStore((s) => s.lang)
  const dropdownRef = useRef<HTMLDivElement>(null)
  
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [village, setVillage] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    searchParams.get('role')?.toUpperCase() === 'FARMER' ? 'FARMER' : 'BUYER'
  )
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')
  const [existingAccount, setExistingAccount] = useState(false)
  const [registeredRole, setRegisteredRole] = useState<UserRole | null>(null)
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setRoleDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const roleOptions = [
    { value: 'FARMER' as UserRole, label: 'Farmer', icon: '🧑‍🌾' },
    { value: 'BUYER' as UserRole, label: 'Buyer', icon: '🛒' },
  ]

  const selectedRoleOption = (Array.isArray(roleOptions) ? roleOptions : []).find(r => r.value === selectedRole)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setWarning('')
    setExistingAccount(false)
    setRegisteredRole(null)

    if (!agreedToTerms) {
      setError(t('pleaseAgreeToTerms'))
      return
    }

    if (password !== confirmPassword) {
      setError(t('passwordsDoNotMatch'))
      return
    }

    if (password.length < 6) {
      setError(t('passwordMustBeAtLeast6Chars'))
      return
    }

    startTransition(async () => {
      const result = await register(email, password, name, selectedRole, phone, village)
      if (result.success) {
        if (result.warning) {
          console.error('Profile save warning:', result.warning)
          setWarning(result.warning)
          setRegisteredRole(selectedRole)
          return
        }
        if (selectedRole === 'FARMER') {
          router.push('/farmer/dashboard')
        } else {
          router.push('/buyer/marketplace')
        }
      } else {
        if (result.error) console.error('Registration error:', result.error)
        setError(result.error || t('emailAlreadyExistsOrRegistrationFailed'))
        setExistingAccount(Boolean(result.existingAccount))
        if (result.warning) {
          console.error('Profile save error:', result.warning)
          setWarning(result.warning)
        }
      }
    })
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
            <CardTitle className="text-2xl font-bold text-gray-900">{t('createAccount')}</CardTitle>
            <p className="text-gray-500 text-sm">{t('joinOurCommunity')}</p>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100 whitespace-pre-wrap break-words">
                  {error}
                  {existingAccount && (
                    <div className="mt-2">
                      <Link
                        href="/login"
                        className="font-semibold text-farmer-700 hover:underline"
                      >
                        Go to login
                      </Link>
                    </div>
                  )}
                </div>
              )}
              {warning && (
                <div className="p-3 text-sm text-amber-700 bg-amber-50 rounded-xl border border-amber-200 whitespace-pre-wrap break-words">
                  {warning}
                  {registeredRole && (
                    <div className="mt-2">
                      <Link
                        href={registeredRole === 'FARMER' ? '/farmer/dashboard' : '/buyer/marketplace'}
                        className="font-semibold text-farmer-700 hover:underline"
                      >
                        Continue to dashboard
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Role Selector Dropdown */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">{t('imABuyer')?.includes('Buyer') ? 'I am a...' : 'నేను...'}</Label>
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-left hover:border-farmer-400 transition-colors focus:outline-none focus:ring-2 focus:ring-farmer-500/20 focus:border-farmer-500"
                  >
                    <span className="flex items-center gap-3">
                      <span className="text-xl">{selectedRoleOption?.icon}</span>
                      <span className="font-medium text-gray-800">{selectedRoleOption?.label}</span>
                    </span>
                    <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${roleDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {roleDropdownOpen && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
                      {(Array.isArray(roleOptions) ? roleOptions : []).map((role) => (
                        <button
                          key={role.value}
                          type="button"
                          onClick={() => {
                            setSelectedRole(role.value)
                            setRoleDropdownOpen(false)
                          }}
                          className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-farmer-50 transition-colors ${selectedRole === role.value ? 'bg-farmer-50 text-farmer-700' : 'text-gray-700'}`}
                        >
                          <span className="text-xl">{role.icon}</span>
                          <span className="font-medium">{role.label}</span>
                          {selectedRole === role.value && (
                            <span className="ml-auto text-farmer-600">✓</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Full Name */}
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium text-gray-700">{t('fullName')}</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="name"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-10 h-12 rounded-xl border-gray-200 focus:border-farmer-500 focus:ring-farmer-500/20"
                    required
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-gray-700">{t('email')} Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-12 rounded-xl border-gray-200 focus:border-farmer-500 focus:ring-farmer-500/20"
                    required
                  />
                </div>
              </div>

              {/* Mobile Number */}
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium text-gray-700">{t('mobileNumber')}</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-10 h-12 rounded-xl border-gray-200 focus:border-farmer-500 focus:ring-farmer-500/20"
                  />
                </div>
              </div>

              {/* Village */}
              <div className="space-y-2">
                <Label htmlFor="village" className="text-sm font-medium text-gray-700">
                  {lang === 'te' ? 'గ్రామం' : 'Village'}
                </Label>
                <Input
                  id="village"
                  placeholder={lang === 'te' ? 'మీ గ్రామం నమోదు చేయండి' : 'Enter your village'}
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="h-12 rounded-xl border-gray-200 focus:border-farmer-500 focus:ring-farmer-500/20"
                />
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-gray-700">{t('password')}</Label>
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

              {/* Confirm Password */}
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700">{t('confirmPassword')}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-10 pr-10 h-12 rounded-xl border-gray-200 focus:border-farmer-500 focus:ring-farmer-500/20"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Terms & Conditions */}
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="terms"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-farmer-600 focus:ring-farmer-500"
                />
                <label htmlFor="terms" className="text-sm text-gray-600">
                  I agree to the{' '}
                  <Link href="/terms" className="text-farmer-600 hover:text-farmer-700 hover:underline font-medium">
                    {t('termsAndConditions')}
                  </Link>
                  {' '}and{' '}
                  <Link href="/privacy-policy" className="text-farmer-600 hover:text-farmer-700 hover:underline font-medium">
                    {t('privacyPolicy')}
                  </Link>
                </label>
              </div>

              <Button
                type="submit"
                className="w-full h-12 bg-farmer-800 hover:bg-farmer-900 text-white rounded-xl font-semibold text-base shadow-lg shadow-farmer-800/25 transition-all hover:shadow-xl hover:shadow-farmer-800/30 active:scale-[0.98]"
                disabled={isLoading || isPending}
              >
                {isLoading || isPending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    {t('creatingAccount')}
                  </>
                ) : (
                  t('register')
                )}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="justify-center pb-6">
            <p className="text-sm text-gray-500">
              {t('alreadyHaveAccount')} {' '}
              <Link href="/login" className="text-farmer-600 hover:text-farmer-700 hover:underline font-semibold">
                {t('login')}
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

export default function RegisterPage() {
  const t = useI18nStore((s) => s.t)

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-farmer-900 via-farmer-800 to-green-900 flex items-center justify-center p-4">
        <div className="text-white text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>{t('loading')}</p>
        </div>
      </div>
    }>
      <RegisterForm />
    </Suspense>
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
