import { create } from 'zustand'
import {
  LANGUAGES,
  LANGUAGE_STORAGE_KEY,
  LanguageCode,
  isLanguageCode,
  loadLanguageFromStorage,
  saveLanguageToStorage,
  translate,
} from '@/lib/translations'

export type { LanguageCode } from '@/lib/translations'

interface LanguageStore {
  lang: LanguageCode
  hydrated: boolean
  hydratedFromStorage: boolean
  setLang: (lang: LanguageCode) => void
  hydrate: () => void
  t: (key: string) => string
}

export const useLanguageStore = create<LanguageStore>()((set, get) => ({
  lang: 'en',
  hydrated: false,
  hydratedFromStorage: false,

  setLang: (lang: LanguageCode) => {
    saveLanguageToStorage(lang)
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang
    }
    set({ lang, hydrated: true, hydratedFromStorage: true })
  },

  hydrate: () => {
    if (typeof window === 'undefined') {
      set({ hydrated: true })
      return
    }
    const stored = loadLanguageFromStorage()
    if (stored) {
      set({ lang: stored, hydrated: true, hydratedFromStorage: true })
    } else {
      set({ hydrated: true, hydratedFromStorage: false })
    }
  },

  t: (key: string) => {
    const { lang } = get()
    const value = translate(lang, key)
    return value ?? translate('en', key) ?? key
  },
}))

// Convenience helpers used outside React.
export function getSavedLanguage(): LanguageCode {
  const stored = loadLanguageFromStorage()
  return stored ?? 'en'
}

export function hasChosenLanguage(): boolean {
  return loadLanguageFromStorage() !== null
}

export { LANGUAGES, isLanguageCode } from '@/lib/translations'
export { isLanguageCode as isLang } from '@/lib/translations'
export type { LanguageCode as AppLanguageCode } from '@/lib/translations'

// Ensure the store is hydrated on the client as soon as it is imported.
if (typeof window !== 'undefined') {
  useLanguageStore.getState().hydrate()
}
