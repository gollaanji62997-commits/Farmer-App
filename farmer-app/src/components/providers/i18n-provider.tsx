'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useI18nStore } from '@/stores/i18n-store'

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const { t, setLang } = useI18nStore()
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    setMounted(true)
  }, [])

  // The home page has its own language toggle in the top bar.
  const showFloatingSwitcher = pathname !== '/'

  return (
    <>
      {children}
      {showFloatingSwitcher && <LanguageSwitcher t={t} setLang={setLang} mounted={mounted} />}
    </>
  )
}

function LanguageSwitcher({
  t,
  setLang,
  mounted,
}: {
  t: (key: keyof import('@/lib/i18n').I18nDict) => string
  setLang: (lang: import('@/lib/i18n').I18nLang) => void
  mounted: boolean
}) {
  const currentLang = useI18nStore((s) => s.lang)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('i18n-storage')
      if (stored === 'en' || stored === 'te') {
        setLang(stored)
      }
    } catch {
      // ignore storage errors; keep server/client match
    }
  }, [setLang])

  return (
    <div
      role="status"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-white/90 backdrop-blur border border-gray-200 rounded-full px-4 py-2 shadow-lg text-sm"
      aria-label="Language switcher"
    >
      <span className="text-gray-600">{mounted ? t('language') : 'Language'}:</span>
      <button
        className={`px-3 py-1 rounded-full font-medium transition-colors ${currentLang === 'en' ? 'bg-farmer-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
        onClick={() => setLang('en')}
        aria-pressed={currentLang === 'en'}
      >
        EN
      </button>
      <button
        className={`px-3 py-1 rounded-full font-medium transition-colors ${currentLang === 'te' ? 'bg-farmer-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
        onClick={() => setLang('te')}
        aria-pressed={currentLang === 'te'}
      >
        తెలుగు
      </button>
    </div>
  )
}
