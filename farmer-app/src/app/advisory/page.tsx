'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import AppSplash from '@/components/common/AppSplash'
import { Plus, Sprout, Bug, Leaf, Calendar } from 'lucide-react'

type MyCrop = { name: string; emoji: string; sowingDate: string }

const CROPS = [
  { name: 'Rice', emoji: '🌾' },
  { name: 'Jowar', emoji: '🌾' },
  { name: 'Tomato', emoji: '🍅' },
  { name: 'Chilli', emoji: '🌶️' },
  { name: 'Cotton', emoji: '☁️' },
  { name: 'Corn', emoji: '🌽' },
  { name: 'Onion', emoji: '🧅' },
  { name: 'Potato', emoji: '🥔' },
  { name: 'Sugarcane', emoji: '🍬' },
  { name: 'Groundnut', emoji: '🥜' },
  { name: 'Brinjal', emoji: '🍆' },
  { name: 'Banana', emoji: '🍌' },
  { name: 'Mango', emoji: '🥭' },
  { name: 'Cabbage', emoji: '🥬' },
  { name: 'Cauliflower', emoji: '🥦' },
  { name: 'Pulses', emoji: '🫘' },
]

const STORAGE_KEY = 'freshfarm_my_crops'

export default function AdvisoryPage() {
  const router = useRouter()
  const { user, isAuthenticated, hydrated, initialized, initializing, initialize } = useAuthStore()
  const [mounted, setMounted] = useState(false)
  const [myCrops, setMyCrops] = useState<MyCrop[]>([])
  const [dateEditor, setDateEditor] = useState<string | null>(null)

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    if (!hydrated || !initialized || initializing) return
    if (!isAuthenticated || !user) {
      router.replace('/login')
      return
    }
    if (user.role === 'ADMIN') {
      router.replace('/admin')
    }
  }, [hydrated, initialized, initializing, isAuthenticated, user, router])

  useEffect(() => {
    setMounted(true)
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setMyCrops(JSON.parse(raw))
    } catch {
      setMyCrops([])
    }
  }, [])

  useEffect(() => {
    if (!mounted) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(myCrops))
    } catch {
      // ignore
    }
  }, [myCrops, mounted])

  if (!hydrated || !initialized || initializing || !mounted) {
    return <AppSplash message="Loading FreshFarm AI..." />
  }
  if (!isAuthenticated || !user) {
    return <AppSplash message="Redirecting to login..." />
  }
  if (user.role === 'ADMIN') {
    return <AppSplash message="Redirecting to command center..." />
  }

  const emojiFor = (name: string) => CROPS.find((c) => c.name === name)?.emoji ?? '🌱'

  const toggleCrop = (name: string) => {
    setMyCrops((prev) => {
      const exists = prev.some((c) => c.name === name)
      if (exists) return prev.filter((c) => c.name !== name)
      return [...prev, { name, emoji: emojiFor(name), sowingDate: '' }]
    })
  }

  const updateDate = (name: string, date: string) => {
    setMyCrops((prev) => prev.map((c) => (c.name === name ? { ...c, sowingDate: date } : c)))
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ECFDF5] via-[#F7FEE7] to-[#FFFBEB] pb-24 text-gray-900">
      <header className="mx-auto w-full max-w-md px-4 pt-4">
        <div className="rounded-3xl border border-emerald-100/80 bg-white p-4 shadow-sm">
          <h1 className="text-xl font-extrabold text-gray-900">My Crops</h1>
          <p className="mt-1 text-xs text-gray-500">Track sowing dates and add crops to your farm.</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md space-y-5 px-4 pt-4">
        {/* My Crops */}
        <section>
          <h2 className="mb-3 text-base font-extrabold text-gray-900">My Crops</h2>
          {myCrops.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-6 text-center text-sm text-gray-500">
              No crops added yet. Tap + below to add your crops.
            </div>
          ) : (
            <div className="space-y-3">
              {myCrops.map((crop) => (
                <div key={crop.name} className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-3 shadow-sm">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-2xl">
                    {crop.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900">{crop.name}</p>
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      Sowing / transplanting: {crop.sowingDate || 'Not set'}
                    </p>
                    {dateEditor === crop.name ? (
                      <input
                        type="date"
                        value={crop.sowingDate}
                        onChange={(e) => updateDate(crop.name, e.target.value)}
                        onBlur={() => setDateEditor(null)}
                        className="mt-2 w-full rounded-xl border border-emerald-100 px-3 py-1.5 text-xs"
                        autoFocus
                      />
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDateEditor(crop.name)}
                    className="shrink-0 rounded-full bg-red-100 px-3 py-1.5 text-[10px] font-bold text-red-700"
                  >
                    Update date
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Action strip */}
        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
            <div className="flex items-center gap-2">
              <Leaf className="h-5 w-5 text-emerald-700" />
              <p className="text-sm font-bold text-emerald-900">Crop Doctor</p>
            </div>
            <p className="mt-1 text-[11px] text-emerald-700">AI leaf scan for disease diagnosis.</p>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bug className="h-5 w-5 text-amber-700" />
                <p className="text-sm font-bold text-amber-900">Pest & Disease Alerts</p>
              </div>
              <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">New</span>
            </div>
            <p className="mt-1 text-[11px] text-amber-700">Latest pest warnings for your area.</p>
          </div>
        </section>

        {/* Add Your Crops */}
        <section>
          <h2 className="mb-3 text-base font-extrabold text-gray-900">Add Your Crops</h2>
          <div className="grid grid-cols-3 gap-3">
            {CROPS.map((crop) => {
              const added = myCrops.some((c) => c.name === crop.name)
              return (
                <div key={crop.name} className="flex flex-col items-center gap-2 rounded-2xl border border-emerald-100 bg-white p-3 shadow-sm">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl">
                    {crop.emoji}
                  </span>
                  <span className="text-[11px] font-bold text-gray-900">{crop.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleCrop(crop.name)}
                    className={`flex h-8 w-16 items-center justify-center rounded-full text-sm font-extrabold text-white shadow-sm ${added ? 'bg-emerald-600' : 'bg-[#15803D]'}`}
                    aria-label={added ? `Remove ${crop.name}` : `Add ${crop.name}`}
                  >
                    {added ? '✓' : <Plus className="h-4 w-4" />}
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      </main>
    </div>
  )
}
