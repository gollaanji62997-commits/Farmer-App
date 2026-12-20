import { create } from 'zustand'
import { I18nDict, I18nLang, en, te } from '@/lib/i18n'
import { translate } from '@/lib/translations'
import {
  useLanguageStore,
  getSavedLanguage,
  isLanguageCode as isLang,
  type LanguageCode,
} from '@/stores/useLanguageStore'

const STORAGE_KEY = 'i18n-storage'

function readStoredLang(): I18nLang | null {
  if (typeof window === 'undefined') return null
  const stored = getSavedLanguage()
  return isLang(stored) ? (stored as I18nLang) : null
}

function saveLangToStorage(lang: I18nLang): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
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
  lang: (readStoredLang() ?? 'en') as I18nLang,

  setLang: (lang: I18nLang) => {
    saveLangToStorage(lang)
    set({ lang })
    if (isLang(lang)) {
      useLanguageStore.getState().setLang(lang as LanguageCode)
    }
  },

  t: (key: keyof I18nDict) => {
    const { lang } = get()
    const translated = translate(lang, String(key))
    if (translated) return translated
    if (lang === 'te') return te[key] ?? en[key] ?? String(key)
    return en[key] ?? String(key)
  },
}))

// Keep in sync when the language changes from the language store.
useLanguageStore.subscribe((state, prev) => {
  if (state.lang !== prev.lang && useI18nStore.getState().lang !== state.lang) {
    useI18nStore.setState({ lang: state.lang as I18nLang })
  }
})

export function loadLangFromStorage(): I18nLang | null {
  return readStoredLang()
}

export { LanguageCode }
