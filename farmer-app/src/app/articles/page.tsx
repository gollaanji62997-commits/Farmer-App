'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { X, Bookmark, BookmarkCheck } from 'lucide-react'

type Article = {
  title: string
  te: string
  steps: string[]
  dosage: string
}

const ARTICLES: Article[] = [
  {
    title: 'How to control leaf curl in tomato',
    te: 'టమోటాలో ఆకు ముడత నియంత్రణ',
    steps: ['Remove affected leaves', 'Spray neem oil 5ml/L', 'Avoid excess nitrogen', 'Maintain spacing'],
    dosage: 'Neem oil 5ml per liter water, spray every 7 days.',
  },
  {
    title: 'Best fertilizer schedule for onion',
    te: 'ఉల్లికి ఎరువు క్రమం',
    steps: ['Basal DAP 50kg/acre', 'Top dress urea at 30 days', 'Potash at 45 days', 'Micronutrients at 60 days'],
    dosage: 'DAP 50kg, Urea 25kg, MOP 20kg per acre.',
  },
  {
    title: 'Water management in summer',
    te: 'వేసవిలో నీటి నిర్వహణ',
    steps: ['Mulch soil', 'Irrigate early morning', 'Use drip lines', 'Avoid waterlogging'],
    dosage: 'Drip irrigation 2 hours every alternate day.',
  },
]

export default function ArticlesPage() {
  const [active, setActive] = useState<Article | null>(null)
  const [bookmarks, setBookmarks] = useState<string[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem('freshfarm-bookmarks')
      if (raw) setBookmarks(JSON.parse(raw))
    } catch {
      // Ignore.
    }
  }, [])

  const toggleBookmark = (title: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
      try {
        localStorage.setItem('freshfarm-bookmarks', JSON.stringify(next))
      } catch {
        // Ignore.
      }
      return next
    })
  }

  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <h1 className="text-lg font-extrabold">Expert Articles / నిపుణుల సలహాలు</h1>
      </header>
      <main className="mx-auto w-full max-w-md space-y-3 px-4 pt-4">
        {ARTICLES.map((a) => (
          <button
            key={a.title}
            type="button"
            onClick={() => setActive(a)}
            className="flex w-full items-center gap-3 rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4 text-left transition hover:bg-white/5"
          >
            <div className="flex-1">
              <p className="text-sm font-bold">{a.title}</p>
              <p className="text-[10px] text-white/60">{a.te}</p>
            </div>
            {bookmarks.includes(a.title) ? <BookmarkCheck className="h-5 w-5 text-amber-300" /> : <Bookmark className="h-5 w-5 text-white/40" />}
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
            <p className="mt-2 text-[10px] text-white/60">{active.te}</p>
            <h3 className="mt-3 text-xs font-extrabold text-emerald-300">Step-by-step</h3>
            <ul className="mt-1 space-y-1 text-xs text-white/70">
              {active.steps.map((s, i) => <li key={i}>{i + 1}. {s}</li>)}
            </ul>
            <h3 className="mt-3 text-xs font-extrabold text-emerald-300">Recommended dosage</h3>
            <p className="mt-1 text-xs text-white/70">{active.dosage}</p>
            <button
              type="button"
              onClick={() => toggleBookmark(active.title)}
              className="mt-4 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white"
            >
              {bookmarks.includes(active.title) ? 'Bookmarked' : 'Bookmark'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}