import { create } from 'zustand'
import { I18nDict, I18nLang, en, te } from '@/lib/i18n'

const STORAGE_KEY = 'i18n-storage'

function loadLangFromStorage(): I18nLang | null {
  if (typeof window === 'undefined') return null
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'en' || stored === 'te') return stored
  } catch {
    // ignore read errors
  }
  return null
}

function saveLangToStorage(lang: I18nLang): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // ignore write errors
  }
}

interface I18nStore {
  lang: I18nLang
  setLang: (lang: I18nLang) => void
  t: (key: keyof I18nDict) => string
}

export const useI18nStore = create<I18nStore>()((set, get) => ({
  lang: 'te',

  setLang: (lang: I18nLang) => {
    saveLangToStorage(lang)
    set({ lang })
  },

  t: (key: keyof I18nDict) => {
    const { lang } = get()
    const dict = lang === 'te' ? te : en
    return dict[key] ?? en[key] ?? key
  },
}))

export { loadLangFromStorage }

