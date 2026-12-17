'use client'

import { useEffect, useState } from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import { useI18nStore } from '@/stores/i18n-store'

export default function NetworkStatusBanner() {
  const lang = useI18nStore((s) => s.lang)
  const [isOnline, setIsOnline] = useState(true)
  const [showBackOnline, setShowBackOnline] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    let timer: ReturnType<typeof setTimeout> | null = null

    const handleOnline = () => {
      setIsOnline(true)
      setShowBackOnline(true)
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => setShowBackOnline(false), 3500)
    }
    const handleOffline = () => {
      setIsOnline(false)
      setShowBackOnline(false)
    }

    setIsOnline(window.navigator.onLine)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      if (timer) clearTimeout(timer)
    }
  }, [])

  if (isOnline && !showBackOnline) return null

  if (isOnline) {
    return (
      <div
        role="status"
        className="fixed top-3 left-1/2 z-[60] -translate-x-1/2 flex items-center gap-2 rounded-full bg-green-600 px-4 py-2 text-sm font-medium text-white shadow-lg"
      >
        <Wifi className="h-4 w-4" />
        {lang === 'te' ? 'ఇంటర్నెట్ తిరిగి వచ్చింది — మీరు ఆన్‌లైన్‌లో ఉన్నారు' : 'Back online — you are connected again'}
      </div>
    )
  }

  return (
    <div
      role="alert"
      className="fixed top-0 left-0 right-0 z-[60] flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-sm font-medium text-amber-950 shadow-md"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>
        {lang === 'te'
          ? 'మీరు ఆఫ్‌లైన్‌లో ఉన్నారు. మీ డేటా ఈ పరికరంలో సేవ్ అవుతుంది.'
          : 'You are offline. Your data is saved on this device.'}
      </span>
    </div>
  )
}
