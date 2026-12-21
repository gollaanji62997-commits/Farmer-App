'use client'

import { useState } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'

type News = {
  title: string
  date: string
  district: string
  body: string
  link: string
}

const NEWS: News[] = [
  {
    title: 'Tomato prices rise in AP mandis',
    date: 'Dec 20, 2026',
    district: 'Chittoor',
    body: 'Tomato prices increased by 12% in Madanapalle mandi due to high demand and lower arrivals.',
    link: '/mandi',
  },
  {
    title: 'New subsidy announced for drip irrigation',
    date: 'Dec 19, 2026',
    district: 'Anantapur',
    body: 'State government announced 50% subsidy on drip irrigation kits for small farmers.',
    link: '/schemes',
  },
  {
    title: 'Weather alert: rain expected in Chittoor',
    date: 'Dec 18, 2026',
    district: 'Chittoor',
    body: 'Moderate rain expected over next 48 hours. Secure harvested produce.',
    link: '/weather',
  },
]

export default function NewsPage() {
  const [active, setActive] = useState<News | null>(null)

  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <h1 className="text-lg font-extrabold">News / వ్యవసాయ వార్తలు</h1>
      </header>
      <main className="mx-auto w-full max-w-md space-y-3 px-4 pt-4">
        {NEWS.map((n) => (
          <button
            key={n.title}
            type="button"
            onClick={() => setActive(n)}
            className="w-full rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4 text-left transition hover:bg-white/5"
          >
            <p className="text-sm font-bold">{n.title}</p>
            <p className="mt-1 text-[10px] text-white/60">{n.date} • {n.district}</p>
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
            <div className="mt-2 flex gap-2 text-[10px] text-white/60">
              <span>{active.date}</span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-300">{active.district}</span>
            </div>
            <p className="mt-3 text-xs text-white/70">{active.body}</p>
            <Link href={active.link} className="mt-4 block w-full rounded-xl bg-emerald-600 py-2 text-center text-sm font-bold text-white">
              Open Related Page
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}