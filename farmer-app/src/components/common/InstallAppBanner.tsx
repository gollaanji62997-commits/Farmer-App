'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Download, X } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const DISMISS_KEY = 'farmer_app_install_dismissed_v1'

export default function InstallAppBanner() {
  const pathname = usePathname()
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [visible, setVisible] = useState(false)
  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      if (window.localStorage.getItem(DISMISS_KEY) === '1') return
    } catch {
      // ignore storage errors
    }
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    if (standalone) return

    const ua = window.navigator.userAgent || ''
    const iosDevice = /iPad|iPhone|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua)
    if (iosDevice) {
      setIsIOS(true)
      setVisible(true)
    }

    const handler = (event: Event) => {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
      setVisible(true)
    }
    const installedHandler = () => {
      setVisible(false)
      setDeferredPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', handler)
    window.addEventListener('appinstalled', installedHandler)
    return () => {
      window.removeEventListener('beforeinstallprompt', handler)
      window.removeEventListener('appinstalled', installedHandler)
    }
  }, [])

  const dismiss = () => {
    setVisible(false)
    try {
      window.localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      // ignore storage errors
    }
  }

  const handleInstall = async () => {
    if (!deferredPrompt) {
      dismiss()
      return
    }
    try {
      await deferredPrompt.prompt()
      await deferredPrompt.userChoice
    } catch (err) {
      console.error('Install prompt error:', err)
    }
    setDeferredPrompt(null)
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      role="region"
      aria-label="Install app"
      className={`fixed left-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 rounded-2xl border border-green-200 bg-white/95 p-3 shadow-xl backdrop-blur ${
        pathname === '/' ? 'bottom-24' : 'bottom-4'
      }`}
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700">
          <Download className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900">Install App / యాప్ ఇన్‌స్టాల్ చేయండి</p>
          <p className="text-xs text-gray-500">
            {isIOS && !deferredPrompt
              ? 'Share → Add to Home Screen / షేర్ → హోమ్ స్క్రీన్‌కు జోడించండి'
              : 'Add Farmer App to your home screen / హోమ్ స్క్రీన్‌కు జోడించండి'}
          </p>
        </div>
        {!isIOS || deferredPrompt ? (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-green-600 px-3 text-sm font-semibold text-white hover:bg-green-700 active:bg-green-800"
          >
            Install
          </button>
        ) : null}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install banner"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
