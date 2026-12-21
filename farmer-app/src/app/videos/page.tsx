'use client'

import { useState } from 'react'
import Link from 'next/link'
import { X, PlayCircle } from 'lucide-react'

type Video = {
  title: string
  te: string
  duration: string
  summary: string
  steps: string[]
}

const VIDEOS: Video[] = [
  {
    title: 'Tomato farming tips',
    te: 'టమోటా సాగు చిట్కాలు',
    duration: '8:42',
    summary: 'Best practices for tomato nursery, irrigation, and pest control.',
    steps: ['Prepare raised beds', 'Use drip irrigation', 'Apply neem oil weekly', 'Harvest at breaker stage'],
  },
  {
    title: 'Organic pest control',
    te: 'సేంద్రీయ పురుగు నియంత్రణ',
    duration: '6:15',
    summary: 'Natural sprays and companion planting to reduce pests.',
    steps: ['Mix neem + garlic spray', 'Spray early morning', 'Remove infected leaves', 'Repeat every 7 days'],
  },
  {
    title: 'Tractor maintenance',
    te: 'ట్రాక్టర్ నిర్వహణ',
    duration: '10:03',
    summary: 'Daily checks and seasonal service for tractors.',
    steps: ['Check engine oil', 'Inspect tires', 'Clean air filter', 'Grease moving parts'],
  },
]

export default function VideosPage() {
  const [active, setActive] = useState<Video | null>(null)

  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <h1 className="text-lg font-extrabold">Videos / వీడియోలు</h1>
      </header>
      <main className="mx-auto w-full max-w-md space-y-3 px-4 pt-4">
        {VIDEOS.map((v) => (
          <button
            key={v.title}
            type="button"
            onClick={() => setActive(v)}
            className="flex w-full items-center gap-3 rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4 text-left transition hover:bg-white/5"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
              <PlayCircle className="h-6 w-6" />
            </span>
            <div className="flex-1">
              <p className="text-sm font-bold">{v.title}</p>
              <p className="text-[10px] text-white/60">{v.te}</p>
            </div>
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[9px] font-bold text-amber-300">{v.duration}</span>
          </button>
        ))}
      </main>

      {active && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-5 text-white">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">{active.title}</h2>
              <button type="button" onClick={() => setActive(null)}><X className="h-5 w-5 text-white/60" /></button>
            </div>
            <div className="mt-3 flex h-36 items-center justify-center rounded-xl bg-black/40 text-4xl">▶</div>
            <p className="mt-3 text-xs text-white/70">{active.summary}</p>
            <p className="mt-2 text-[10px] font-bold text-emerald-300">Duration: {active.duration}</p>
            <ul className="mt-3 space-y-1 text-xs text-white/70">
              {active.steps.map((s, i) => <li key={i}>• {s}</li>)}
            </ul>
            <button type="button" onClick={() => setActive(null)} className="mt-4 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white">Close</button>
          </div>
        </div>
      )}
    </div>
  )
}