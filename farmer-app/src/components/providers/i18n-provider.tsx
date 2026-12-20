'use client'

import { useEffect } from 'react'
import { useLanguageStore } from '@/stores/useLanguageStore'
import { useI18nStore } from '@/stores/i18n-store'

export function I18nProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    useLanguageStore.getState().hydrate()
    const lang = useLanguageStore.getState().lang
    useI18nStore.getState().setLang(lang as any)
  }, [])

  return <>{children}</>
}
