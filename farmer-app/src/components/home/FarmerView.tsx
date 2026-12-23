'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Leaf,
  Bell,
  Sprout,
  CloudSun,
  Mic,
  Home as HomeIcon,
  Package,
  User,
} from 'lucide-react'
import LogoutButton from '@/components/LogoutButton'
import VoiceSellModal from '@/components/VoiceSellModal'

type FfUser = { name?: string; email?: string; role?: string; village?: string }

export default function FarmerView() {
  const router = useRouter()
  const [user, setUser] = useState<FfUser | null>(null)
  const [voiceOpen, setVoiceOpen] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ff_user')
      if (raw) setUser(JSON.parse(raw) as FfUser)
    } catch {
      setUser(null)
    }
  }, [])

  const userName = user?.name?.trim() || 'రైతు గారు'

  const tiles = [
    {
      labelTe: 'పంట అమ్మకం',
      labelEn: 'Sell My Crop',
      bg: 'bg-emerald-50 border-emerald-200',
      icon: '🌾🎙️',
      action: () => setVoiceOpen(true),
    },
    {
      labelTe: 'మండి ధరలు',
      labelEn: 'Mandi Prices',
      bg: 'bg-blue-50 border-blue-200',
      icon: '📊',
      href: '/mandi',
    },
    {
      labelTe: 'లైవ్ వాతావరణం',
      labelEn: 'Live Weather',
      bg: 'bg-sky-50 border-sky-200',
      icon: '🌦️',
      href: '/weather',
    },
    {
      labelTe: 'వీడియోలు & సలహాలు',
      labelEn: 'Learn Farming',
      bg: 'bg-purple-50 border-purple-200',
      icon: '▶️',
      href: '/videos',
    },
    {
      labelTe: 'ప్రభుత్వ పథకాలు',
      labelEn: 'Govt. Schemes',
      bg: 'bg-amber-50 border-amber-200',
      icon: '🏛️',
      href: '/schemes',
    },
    {
      labelTe: 'విత్తనాలు & ఎరువులు',
      labelEn: 'Input Store',
      bg: 'bg-orange-50 border-orange-200',
      icon: '🛍️',
      href: '/products',
    },
  ]

  return (
    <div className="min-h-screen w-full max-w-md mx-auto bg-[#F4F7F5] text-gray-900 antialiased pb-32">
      {/* Top Green Header */}
      <header className="sticky top-0 z-30 bg-[#16A34A] text-white">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-wide">FreshFarm AI</p>
              <p className="text-[10px] text-white/80">నమస్కారం, {userName}!</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-white/90">Madanapalle, AP</span>
            <button
              type="button"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white"
              aria-label="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
            </button>
            <LogoutButton
              type="user"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white"
              label=""
            />
          </div>
        </div>
      </header>

      <main className="space-y-4 px-4 pt-4">
        {/* Live Weather Strip */}
        <Link
          href="/weather"
          className="block rounded-2xl bg-white shadow-sm border border-gray-100 p-4"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 text-xl">
              🌦️
            </span>
            <div className="flex-1">
              <p className="text-sm font-bold text-gray-900">Live Weather</p>
              <p className="text-xs text-gray-500">లైవ్ వాతావరణం • Tap for Live Satellite Weather</p>
            </div>
            <CloudSun className="h-5 w-5 text-sky-500" />
          </div>
        </Link>

        {/* Hero AI Crop Doctor Banner */}
        <Link
          href="/disease-scanner"
          className="block rounded-2xl bg-gradient-to-r from-[#16A34A] to-emerald-600 text-white shadow-sm p-4"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 text-2xl">
              🌿📷
            </span>
            <div className="flex-1">
              <p className="text-sm font-extrabold">AI Crop Doctor</p>
              <p className="text-xs text-white/90">ఆకు ఫోటో స్కాన్</p>
              <p className="text-[10px] text-white/80">వ్యాధిని గుర్తించి మందు తెలుసుకోండి</p>
            </div>
            <Sprout className="h-5 w-5 text-white/80" />
          </div>
        </Link>

        {/* 2x3 Color-Coded Visual Grid */}
        <div className="grid grid-cols-2 gap-3">
          {tiles.map((tile) => {
            const content = (
              <div className={`rounded-2xl border p-4 flex flex-col items-center justify-center gap-2 ${tile.bg} h-32`}>
                <span className="text-3xl">{tile.icon}</span>
                <p className="text-sm font-bold text-gray-900 text-center leading-tight">{tile.labelTe}</p>
                <p className="text-[10px] text-gray-500 text-center">{tile.labelEn}</p>
              </div>
            )
            if (tile.href) {
              return (
                <Link key={tile.labelTe} href={tile.href}>
                  {content}
                </Link>
              )
            }
            return (
              <button key={tile.labelTe} type="button" onClick={tile.action} className="text-left">
                {content}
              </button>
            )
          })}
        </div>
      </main>

      {/* Fixed Voice Pill */}
      <div className="fixed bottom-16 left-0 right-0 z-30 flex justify-center px-4">
        <button
          type="button"
          onClick={() => setVoiceOpen(true)}
          className="w-full max-w-md h-12 rounded-full bg-[#16A34A] text-white font-bold shadow-lg inline-flex items-center justify-center gap-2"
        >
          <Mic className="h-5 w-5" />
          🎙️ మాట్లాడి అమ్మండి (Tap & Speak)
        </button>
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-gray-100 bg-white">
        <div className="mx-auto flex w-full max-w-md items-center justify-around gap-1 px-2 py-2">
          <Link href="/" className="flex flex-col items-center gap-0.5 text-[#16A34A]">
            <HomeIcon className="h-5 w-5" />
            <span className="text-[9px] font-bold">Home</span>
          </Link>
          <Link href="/orders" className="flex flex-col items-center gap-0.5 text-gray-500">
            <Sprout className="h-5 w-5" />
            <span className="text-[9px] font-bold">My Crops</span>
          </Link>
          <Link href="/orders" className="flex flex-col items-center gap-0.5 text-gray-500">
            <Package className="h-5 w-5" />
            <span className="text-[9px] font-bold">Orders</span>
          </Link>
          <Link href="/profile" className="flex flex-col items-center gap-0.5 text-gray-500">
            <User className="h-5 w-5" />
            <span className="text-[9px] font-bold">Profile</span>
          </Link>
        </div>
      </nav>

      {voiceOpen && (
        <VoiceSellModal open={voiceOpen} onClose={() => setVoiceOpen(false)} />
      )}
    </div>
  )
}