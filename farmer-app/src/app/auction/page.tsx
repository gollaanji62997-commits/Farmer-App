'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Gavel, PlayCircle } from 'lucide-react'

type Bid = { bidder: string; amount: number; at: string }
type Lot = {
  id: string
  crop: string
  quantity: string
  location: string
  currentBid: number
  endsAt: number
  bids: Bid[]
  videoUrl?: string
}

const LOTS_KEY = 'freshfarm-auction-lots'

const INITIAL: Lot[] = [
  { id: '1', crop: 'Tomato', quantity: '50 Quintals', location: 'Madanapalle', currentBid: 2400, endsAt: Date.now() + 1000 * 60 * 15, bids: [] },
  { id: '2', crop: 'Onion', quantity: '30 Quintals', location: 'Kurnool', currentBid: 2100, endsAt: Date.now() + 1000 * 60 * 25, bids: [] },
  { id: '3', crop: 'Chilli', quantity: '20 Quintals', location: 'Guntur', currentBid: 7800, endsAt: Date.now() + 1000 * 60 * 40, bids: [] },
]

export default function AuctionPage() {
  const [lots, setLots] = useState<Lot[]>([])
  const [selectedId, setSelectedId] = useState<string>('1')
  const [bidder, setBidder] = useState('')
  const [bidAmount, setBidAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOTS_KEY)
      if (raw) setLots(JSON.parse(raw))
      else {
        setLots(INITIAL)
        localStorage.setItem(LOTS_KEY, JSON.stringify(INITIAL))
      }
    } catch {
      setLots(INITIAL)
    }
  }, [])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const persist = (next: Lot[]) => {
    setLots(next)
    try {
      localStorage.setItem(LOTS_KEY, JSON.stringify(next))
    } catch {
      // Ignore.
    }
  }

  const selected = lots.find((l) => l.id === selectedId) || lots[0]

  const placeBid = () => {
    if (!selected) return
    setError(null)
    const amount = Number(bidAmount)
    if (!bidder.trim()) {
      setError('Enter bidder name')
      return
    }
    if (!amount || amount <= selected.currentBid) {
      setError(`Bid must be greater than ₹${selected.currentBid}`)
      return
    }
    const newBid: Bid = { bidder: bidder.trim(), amount, at: new Date().toISOString() }
    const updated: Lot = {
      ...selected,
      currentBid: amount,
      bids: [newBid, ...selected.bids],
    }
    persist(lots.map((l) => (l.id === selected.id ? updated : l)))
    setBidAmount('')
  }

  const formatCountdown = (endsAt: number) => {
    const diff = endsAt - now
    if (diff <= 0) return 'Ended'
    const h = Math.floor(diff / 3600000)
    const m = Math.floor((diff % 3600000) / 60000)
    const s = Math.floor((diff % 60000) / 1000)
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div className="min-h-screen bg-[#030E09] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <div>
          <h1 className="text-lg font-extrabold">Live Auction / లైవ్ వేలం</h1>
          <p className="text-[11px] text-white/60">Digital mandi bidding</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md space-y-4 px-4 pt-4">
        {selected && (
          <div className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4">
            <div className="flex items-center gap-2">
              <Gavel className="h-5 w-5 text-amber-300" />
              <h2 className="text-sm font-extrabold">{selected.crop} • {selected.quantity}</h2>
            </div>
            <p className="mt-1 text-xs text-white/60">{selected.location}</p>

            <div className="mt-3 flex items-center justify-center rounded-xl border border-white/10 bg-black/40 py-6">
              <div className="text-center">
                <PlayCircle className="mx-auto h-10 w-10 text-emerald-400" />
                <p className="mt-2 text-xs text-white/60">Crop preview (video)</p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-white/50">Current Highest Bid</p>
                <p className="text-lg font-extrabold text-amber-300">₹{selected.currentBid.toLocaleString('en-IN')}/qtl</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-white/50">Time Left</p>
                <p className="text-lg font-extrabold text-emerald-300">{formatCountdown(selected.endsAt)}</p>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <input value={bidder} onChange={(e) => setBidder(e.target.value)} placeholder="Your name" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
              <input value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} placeholder={`Bid amount ( > ${selected.currentBid})`} type="number" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
              {error && <p className="text-xs text-rose-400">{error}</p>}
              <button type="button" onClick={placeBid} className="w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white">Place Bid</button>
            </div>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-extrabold text-emerald-300">Bidder History</p>
              {selected.bids.length === 0 && <p className="text-xs text-white/60">No bids yet.</p>}
              {selected.bids.map((b, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
                  <span>{b.bidder}</span>
                  <span className="text-amber-300">₹{b.amount.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          {lots.map((lot) => (
            <button
              key={lot.id}
              type="button"
              onClick={() => setSelectedId(lot.id)}
              className={`w-full rounded-xl border p-3 text-left text-xs ${selectedId === lot.id ? 'border-emerald-400 bg-emerald-500/10' : 'border-white/10 bg-white/5'}`}
            >
              {lot.crop} • {lot.quantity} • {lot.location} • Current ₹{lot.currentBid}
            </button>
          ))}
        </div>
      </main>
    </div>
  )
}