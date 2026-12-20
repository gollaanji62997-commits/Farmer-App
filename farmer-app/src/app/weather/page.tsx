'use client'

import { CloudSun } from 'lucide-react'
import VoiceWeatherGuard from '@/components/modules/VoiceWeatherGuard'

export default function WeatherPage() {
  return (
    <div className="min-h-screen bg-[#F7FAF7] pb-24">
      <header className="mx-auto w-full max-w-3xl px-4 pt-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm">
            <CloudSun className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-gray-900">Smart Weather & Harvest Advisory</h1>
            <p className="text-[11px] text-gray-500">స్మార్ట్ వాతావరణం & పంట సలహా</p>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 pt-4">
        <VoiceWeatherGuard />
      </main>
    </div>
  )
}
