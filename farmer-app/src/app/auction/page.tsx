'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Gavel } from 'lucide-react'

type Lot = {
  id: string
  crop: string
  quantity: string
  location: string
  currentBid: number
  bids: number
}

const INITIAL: Lot[] = [
  { id: '1', crop: 'Tomato', quantity: '50 Quintals', location: 'Madanapalle', currentBid: 2400, bids: 12 },
  { id: '2', crop: 'Onion', quantity: '30 Quintals', location: 'Kurnool', currentBid: 2100, bids: 8 },
  { id: '3', crop: 'Chilli', quantity: '20 Quintals', location: 'Guntur', currentBid: 7800, bids: 15 },
]

export default function AuctionPage() {
  const [lots, setLots] = useState(INITIAL)

  const placeBid = (id: string) => {
    setLots((prev) =>
      prev.map((lot) =>
        lot.id === id ? { ...lot, currentBid: lot.currentBid + 50, bids: lot.bids + 1 } : lot,
      ),
    )
  }

  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <div>
          <h1 className="text-lg font-extrabold">Live Auction / లైవ్ వేలం</h1>
          <p className="text-[11px] text-white/60">Digital mandi bidding</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md space-y-3 px-4 pt-4">
        {lots.map((lot) => (
          <div key={lot.id} className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4">
            <div className="flex items-center gap-2">
              <Gavel className="h-5 w-5 text-amber-300" />
              <h2 className="text-sm font-extrabold">{lot.crop} • {lot.quantity}</h2>
            </div>
            <p className="mt-1 text-xs text-white/60">{lot.location}</p>
            <div className="mt-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-white/50">Current Bid</p>
                <p className="text-lg font-extrabold text-amber-300">₹{lot.currentBid.toLocaleString('en-IN')}/qtl</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-white/50">Bids</p>
                <p className="text-sm font-extrabold">{lot.bids}</p>
              </div>
            </div>
            <button type="button" onClick={() => placeBid(lot.id)} className="mt-3 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white">
              Place Bid (+₹50)
            </button>
          </div>
        ))}
      </main>
    </div>
  )
}