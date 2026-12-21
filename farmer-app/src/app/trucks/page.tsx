'use client'

import Link from 'next/link'
import { Truck } from 'lucide-react'

const LISTINGS = [
  { route: 'Madanapalle → Bangalore', departure: '22 Dec 2026', capacity: '8 tons available', cost: '₹1,200 / ton' },
  { route: 'Anantapur → Hyderabad', departure: '23 Dec 2026', capacity: '5 tons available', cost: '₹950 / ton' },
  { route: 'Kurnool → Chennai', departure: '24 Dec 2026', capacity: '10 tons available', cost: '₹1,400 / ton' },
  { route: 'Nellore → Vijayawada', departure: '21 Dec 2026', capacity: '3 tons available', cost: '₹700 / ton' },
]

export default function TrucksPage() {
  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <div>
          <h1 className="text-lg font-extrabold">Truck Pooling / ట్రక్ పూలింగ్</h1>
          <p className="text-[11px] text-white/60">Shared transport listings</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md space-y-3 px-4 pt-4">
        {LISTINGS.map((item) => (
          <div key={item.route} className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-emerald-400" />
              <h2 className="text-sm font-extrabold">{item.route}</h2>
            </div>
            <p className="mt-2 text-xs text-white/70">Departure: {item.departure}</p>
            <p className="text-xs text-white/70">Capacity: {item.capacity}</p>
            <p className="mt-2 text-sm font-extrabold text-amber-300">{item.cost}</p>
            <button type="button" className="mt-3 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white">Book Space</button>
          </div>
        ))}
      </main>
    </div>
  )
}