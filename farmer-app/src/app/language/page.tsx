'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Sprout, Check } from 'lucide-react'
import { LANGUAGES, type LanguageCode, saveLanguageToStorage } from '@/lib/translations'
import { useLanguageStore } from '@/stores/useLanguageStore'
import { useAuthStore } from '@/stores/auth-store'
import { loadUserSession } from '@/lib/session'
import { getHomePath } from '@/lib/auth-routes'
import AppSplash from '@/components/common/AppSplash'

export default function LanguagePage() {
  const router = useRouter()
  const lang = useLanguageStore((s) => s.lang)
  const setLang = useLanguageStore((s) => s.setLang)
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const initialized = useAuthStore((s) => s.initialized)
  const initializing = useAuthStore((s) => s.initializing)
  const [fromSettings, setFromSettings] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      setFromSettings(params.get('from') === 'settings')
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!initialized) {
      useAuthStore.getState().initialize()
    }
  }, [initialized])

  const handleSelect = (code: LanguageCode) => {
    setLang(code)
    saveLanguageToStorage(code)
    if (fromSettings) {
      router.back()
      return
    }
    const stored = loadUserSession()
    const role = user?.role ?? stored?.role ?? null
    const target = isAuthenticated && role ? getHomePath(role) : '/login'
    router.replace(target)
  }

  if (!hydrated || initializing || !initialized) {
    return <AppSplash message="Loading language options..." />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ECFDF5] via-[#F7FEE7] to-[#FFFBEB] px-4 py-8">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#15803D] to-[#0D9488] text-white shadow-lg">
              <Sprout className="h-6 w-6" />
            </span>
            <span className="text-2xl font-extrabold tracking-tight text-gray-900">FreshFarm AI</span>
          </Link>
          <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-gray-900">
            {useLanguageStore.getState().t('selectLanguage')}
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {useLanguageStore.getState().t('selectLanguageSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {LANGUAGES.map((language) => {
            const active = lang === language.code
            return (
              <button
                key={language.code}
                type="button"
                onClick={() => handleSelect(language.code)}
                className={`group flex items-center gap-3 rounded-3xl border bg-white p-4 text-left shadow-[0_8px_30px_rgba(21,128,61,0.06)] transition hover:-translate-y-0.5 hover:shadow-lg ${
                  active ? 'border-[#15803D] ring-2 ring-emerald-200' : 'border-emerald-100'
                }`}
              >
                <span
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${language.gradient} text-xl font-extrabold text-white shadow-md`}
                >
                  {language.script}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-bold text-gray-900">{language.nativeName}</span>
                  <span className="block truncate text-xs font-medium text-gray-500">{language.name}</span>
                </span>
                {active && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-white">
                    <Check className="h-4 w-4" />
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <p className="mt-6 text-center text-xs text-gray-400">
          {useLanguageStore.getState().t('demoNote')}
        </p>
      </div>
    </div>
  )
}
