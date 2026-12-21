'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, ShoppingCart, MessageCircle, Gavel, Package, User, X } from 'lucide-react'
import ChatDrawer from '@/components/ChatDrawer'

type Deal = {
  id: string
  crop: string
  pricePerKg: number
  availableKg: number
  farmer: string
  village: string
  district: string
  category: string
  verified: boolean
}

type Auction = {
  id: string
  crop: string
  quantity: string
  location: string
  currentBid: number
  endsAt: number
  bids: { bidder: string; amount: number; at: string }[]
}

type BuyerOrder = {
  id: string
  crop: string
  qty: number
  total: number
  status: string
  createdAt: string
  farmer: string
  village: string
}

const SAMPLE_DEALS: Deal[] = [
  { id: 'd1', crop: 'Tomato', pricePerKg: 24, availableKg: 500, farmer: 'Ramaiah', village: 'Madanapalle', district: 'Annamayya', category: 'Vegetables', verified: true },
  { id: 'd2', crop: 'Onion', pricePerKg: 32, availableKg: 300, farmer: 'Lakshmi', village: 'Kurnool', district: 'Kurnool', category: 'Vegetables', verified: true },
  { id: 'd3', crop: 'Chilli', pricePerKg: 180, availableKg: 200, farmer: 'Venkat', village: 'Guntur', district: 'Guntur', category: 'Spices', verified: true },
  { id: 'd4', crop: 'Jowar', pricePerKg: 30, availableKg: 1000, farmer: 'Suresh', village: 'Anantapur', district: 'Anantapur', category: 'Grains', verified: true },
  { id: 'd5', crop: 'Mango', pricePerKg: 60, availableKg: 150, farmer: 'Padma', village: 'Tirupati', district: 'Tirupati', category: 'Fruits', verified: true },
]

const CATEGORIES = ['All', 'Vegetables', 'Fruits', 'Grains', 'Spices']

const SAMPLE_AUCTIONS: Auction[] = [
  { id: 'a1', crop: 'Tomato', quantity: '50 Quintals', location: 'Madanapalle', currentBid: 2400, endsAt: Date.now() + 1000 * 60 * 15, bids: [] },
  { id: 'a2', crop: 'Chilli', quantity: '20 Quintals', location: 'Guntur', currentBid: 7800, endsAt: Date.now() + 1000 * 60 * 40, bids: [] },
]

function toNumber(value: unknown): number {
  const n = Number(String(value ?? '').replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

function categoryForCrop(crop: string): string {
  const c = crop.toLowerCase()
  if (c.includes('mango') || c.includes('banana')) return 'Fruits'
  if (c.includes('jowar') || c.includes('paddy') || c.includes('rice')) return 'Grains'
  if (c.includes('chilli') || c.includes('turmeric')) return 'Spices'
  return 'Vegetables'
}

function listingToDeal(l: any, idx: number): Deal {
  const crop = String(l.crop || 'Crop').split('/')[0].trim()
  const pricePerKg = l.price_per_kg ? Number(l.price_per_kg) : toNumber(l.price) || 20
  const availableKg = l.quantity_kg ? Number(l.quantity_kg) : toNumber(l.quantity) || 100
  const village = String(l.village || l.location || 'Village').split(',')[0].trim()
  return {
    id: `fl-${l.id || idx}`,
    crop,
    pricePerKg,
    availableKg,
    farmer: 'Farmer',
    village,
    district: village,
    category: categoryForCrop(crop),
    verified: false,
  }
}

export default function BuyerPortalPage() {
  const [tab, setTab] = useState<'deals' | 'auctions' | 'orders' | 'chat' | 'profile'>('deals')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [deals, setDeals] = useState<Deal[]>(SAMPLE_DEALS)
  const [auctions, setAuctions] = useState<Auction[]>(SAMPLE_AUCTIONS)
  const [orders, setOrders] = useState<BuyerOrder[]>([])
  const [now, setNow] = useState(Date.now())

  const [buyDeal, setBuyDeal] = useState<Deal | null>(null)
  const [buyQty, setBuyQty] = useState('')
  const [chatOpen, setChatOpen] = useState(false)
  const [chatId, setChatId] = useState('buyer-chat')
  const [chatTitle, setChatTitle] = useState('Chat')
  const [invoiceOrder, setInvoiceOrder] = useState<BuyerOrder | null>(null)
  const [trackOrder, setTrackOrder] = useState<BuyerOrder | null>(null)
  const [bidder, setBidder] = useState('')
  const [bidAmount, setBidAmount] = useState('')
  const [bidError, setBidError] = useState<string | null>(null)
  const [selectedAuction, setSelectedAuction] = useState<string>(SAMPLE_AUCTIONS[0].id)

  useEffect(() => {
    const loadListings = () => {
      try {
        const raw = localStorage.getItem('freshfarm-listings')
        if (raw) {
          const list = JSON.parse(raw)
          const converted = Array.isArray(list) ? list.map(listingToDeal) : []
          setDeals([...converted, ...SAMPLE_DEALS])
        }
      } catch {
        setDeals(SAMPLE_DEALS)
      }
    }
    loadListings()
    window.addEventListener('storage', loadListings)
    return () => window.removeEventListener('storage', loadListings)
  }, [])

  useEffect(() => {
    try {
      const raw = localStorage.getItem('freshfarm-buyer-orders')
      if (raw) setOrders(JSON.parse(raw))
    } catch {
      setOrders([])
    }
  }, [])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase()
    return deals.filter((d) => {
      if (category !== 'All' && d.category !== category) return false
      if (!q) return true
      return d.crop.toLowerCase().includes(q) || d.village.toLowerCase().includes(q) || d.district.toLowerCase().includes(q)
    })
  }, [deals, search, category])

  const placeOrder = () => {
    if (!buyDeal) return
    const qty = Number(buyQty) || 0
    if (qty <= 0) return
    const order: BuyerOrder = {
      id: `BO-${Date.now()}`,
      crop: buyDeal.crop,
      qty,
      total: qty * buyDeal.pricePerKg,
      status: 'Escrow Held 🔒',
      createdAt: new Date().toISOString(),
      farmer: buyDeal.farmer,
      village: buyDeal.village,
    }
    const next = [order, ...orders]
    setOrders(next)
    try {
      localStorage.setItem('freshfarm-buyer-orders', JSON.stringify(next))
    } catch {
      // Ignore.
    }
    setBuyDeal(null)
    setBuyQty('')
  }

  const selectedAuctionObj = auctions.find((a) => a.id === selectedAuction) || auctions[0]

  const placeBid = () => {
    if (!selectedAuctionObj) return
    setBidError(null)
    const amount = Number(bidAmount)
    if (!bidder.trim()) {
      setBidError('Enter bidder name')
      return
    }
    if (!amount || amount <= selectedAuctionObj.currentBid) {
      setBidError(`Bid must be greater than ₹${selectedAuctionObj.currentBid}`)
      return
    }
    const updated: Auction = {
      ...selectedAuctionObj,
      currentBid: amount,
      bids: [{ bidder: bidder.trim(), amount, at: new Date().toISOString() }, ...selectedAuctionObj.bids],
    }
    setAuctions(auctions.map((a) => (a.id === selectedAuctionObj.id ? updated : a)))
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
    <div className="min-h-screen bg-[#040D1A] pb-24 text-white">
      <header className="mx-auto w-full max-w-md px-4 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-extrabold tracking-wide">FreshFarm AI • Buyer Portal</p>
            <p className="text-[9px] font-bold tracking-[0.15em] text-cyan-300">కొనుగోలుదారుల పోర్టల్</p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-blue-500/30 bg-[#0A192F] px-3 py-1.5 text-xs font-bold">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 text-[10px] text-white">S</span>
            Sri Sai Traders • Bangalore, KA
            <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[9px] text-cyan-300">Verified</span>
          </div>
        </div>

        {tab === 'deals' && (
          <>
            <div className="mt-4 flex items-center gap-2 rounded-full border border-blue-500/20 bg-[#0A192F] px-4 py-2.5">
              <Search className="h-4 w-4 text-white/50" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search crop or district..." className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/40" />
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((c) => (
                <button key={c} type="button" onClick={() => setCategory(c)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${category === c ? 'border-blue-400 bg-blue-500/20 text-cyan-300' : 'border-white/10 bg-white/5 text-white/70'}`}>
                  {c}
                </button>
              ))}
            </div>
          </>
        )}
      </header>

      <main className="mx-auto w-full max-w-md space-y-4 px-4 pt-4">
        {tab === 'deals' && (
          <div className="space-y-3">
            {filteredDeals.map((d) => (
              <div key={d.id} className="rounded-2xl border border-blue-500/20 bg-[#0A192F] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">{d.crop}</p>
                    <p className="text-[10px] text-white/60">{d.farmer} • {d.village}, {d.district}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-cyan-300">₹{d.pricePerKg}/kg</p>
                    <p className="text-[10px] text-white/60">{d.availableKg} kg available</p>
                  </div>
                </div>
                {d.verified && <span className="mt-2 inline-flex rounded-full bg-blue-500/20 px-2 py-0.5 text-[9px] font-bold text-cyan-300">Verified Farmer</span>}
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => { setBuyDeal(d); setBuyQty('') }} className="flex-1 rounded-xl bg-blue-600 py-2 text-sm font-bold text-white">Buy Now (Escrow)</button>
                  <button type="button" onClick={() => { setChatId(`deal-${d.id}`); setChatTitle(`Chat with ${d.farmer}`); setChatOpen(true) }} className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2 text-sm font-bold text-white">Chat Farmer</button>
                </div>
              </div>
            ))}
            {filteredDeals.length === 0 && <p className="text-center text-xs text-white/60">No deals found.</p>}
          </div>
        )}

        {tab === 'auctions' && (
          <div className="space-y-4">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {auctions.map((a) => (
                <button key={a.id} type="button" onClick={() => setSelectedAuction(a.id)} className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-bold ${selectedAuction === a.id ? 'border-blue-400 bg-blue-500/20 text-cyan-300' : 'border-white/10 bg-white/5 text-white/70'}`}>
                  {a.crop}
                </button>
              ))}
            </div>
            {selectedAuctionObj && (
              <div className="rounded-2xl border border-blue-500/20 bg-[#0A192F] p-4">
                <p className="text-sm font-extrabold">{selectedAuctionObj.crop} • {selectedAuctionObj.quantity}</p>
                <p className="text-xs text-white/60">{selectedAuctionObj.location}</p>
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-white/50">Current Bid</p>
                    <p className="text-lg font-extrabold text-amber-300">₹{selectedAuctionObj.currentBid.toLocaleString('en-IN')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-white/50">Time Left</p>
                    <p className="text-lg font-extrabold text-cyan-300">{formatCountdown(selectedAuctionObj.endsAt)}</p>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  <input value={bidder} onChange={(e) => setBidder(e.target.value)} placeholder="Your name" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
                  <input value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} placeholder={`Bid amount ( > ${selectedAuctionObj.currentBid})`} type="number" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
                  {bidError && <p className="text-xs text-rose-400">{bidError}</p>}
                  <button type="button" onClick={placeBid} className="w-full rounded-xl bg-blue-600 py-2 text-sm font-bold text-white">Place Bid</button>
                </div>
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-extrabold text-cyan-300">Bid History</p>
                  {selectedAuctionObj.bids.length === 0 && <p className="text-xs text-white/60">No bids yet.</p>}
                  {selectedAuctionObj.bids.map((b, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
                      <span>{b.bidder}</span>
                      <span className="text-amber-300">₹{b.amount.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-3">
            {orders.length === 0 && <p className="text-center text-xs text-white/60">No orders yet.</p>}
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-blue-500/20 bg-[#0A192F] p-4">
                <p className="text-sm font-bold">#{o.id} • {o.qty} kg {o.crop}</p>
                <p className="text-xs text-white/60">{o.farmer} • {o.village}</p>
                <p className="mt-1 text-sm font-extrabold text-cyan-300">₹{o.total.toLocaleString('en-IN')}</p>
                <p className="text-xs text-white/60">{o.status}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => setInvoiceOrder(o)} className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-bold text-white">View Invoice / E-Way Bill</button>
                  <button type="button" onClick={() => setTrackOrder(o)} className="flex-1 rounded-xl bg-blue-600 py-2 text-xs font-bold text-white">Track Freight</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'chat' && (
          <div className="space-y-3">
            <p className="text-xs text-white/60">Open chat from a deal to message a farmer.</p>
            <button type="button" onClick={() => { setChatId('buyer-general'); setChatTitle('Farmer Chat'); setChatOpen(true) }} className="w-full rounded-xl bg-blue-600 py-2 text-sm font-bold text-white">Open Chat</button>
          </div>
        )}

        {tab === 'profile' && (
          <div className="rounded-2xl border border-blue-500/20 bg-[#0A192F] p-4">
            <p className="text-sm font-extrabold">Sri Sai Traders</p>
            <p className="text-xs text-white/60">Bangalore, KA • Verified Buyer</p>
            <p className="mt-3 text-xs text-white/60">Orders placed: {orders.length}</p>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-blue-500/20 bg-[#040D1A]/95 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-md items-center justify-around px-2 py-2">
          {[
            { key: 'deals', label: 'Deals' },
            { key: 'auctions', label: 'Auctions' },
            { key: 'orders', label: 'Orders' },
            { key: 'chat', label: 'Chat' },
            { key: 'profile', label: 'Profile' },
          ].map((t) => (
            <button key={t.key} type="button" onClick={() => setTab(t.key as any)} className={`flex flex-1 flex-col items-center gap-1 py-1.5 text-[9px] font-semibold ${tab === t.key ? 'text-cyan-300' : 'text-white/60'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${tab === t.key ? 'bg-cyan-300' : 'bg-transparent'}`} />
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      {buyDeal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A192F] p-4 text-white shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Bulk Order • {buyDeal.crop}</h2>
              <button type="button" onClick={() => setBuyDeal(null)}><X className="h-5 w-5 text-white/60" /></button>
            </div>
            <p className="mt-2 text-xs text-white/60">₹{buyDeal.pricePerKg}/kg • Available {buyDeal.availableKg} kg</p>
            <input value={buyQty} onChange={(e) => setBuyQty(e.target.value)} placeholder="Quantity (kg)" type="number" className="mt-3 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
            <div className="mt-3 space-y-1 text-xs">
              <div className="flex items-center justify-between"><span>Total</span><span className="font-bold text-cyan-300">₹{((Number(buyQty) || 0) * buyDeal.pricePerKg).toLocaleString('en-IN')}</span></div>
              <div className="flex items-center justify-between"><span>Escrow protection fee</span><span className="font-bold text-emerald-300">₹0 - Zero Commission</span></div>
            </div>
            <button type="button" onClick={placeOrder} className="mt-4 w-full rounded-xl bg-blue-600 py-2 text-sm font-bold text-white">Confirm Order (Escrow)</button>
          </div>
        </div>
      )}

      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-4 text-gray-900 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Tax Invoice / E-Way Bill</h2>
              <button type="button" onClick={() => setInvoiceOrder(null)} className="text-gray-500">✕</button>
            </div>
            <div className="mt-3 space-y-1 text-xs">
              <p><strong>Invoice No:</strong> {invoiceOrder.id}</p>
              <p><strong>Date:</strong> {new Date(invoiceOrder.createdAt).toLocaleDateString()}</p>
              <p><strong>Buyer:</strong> Sri Sai Traders, Bangalore, KA</p>
              <p><strong>Seller:</strong> {invoiceOrder.farmer}, {invoiceOrder.village}</p>
              <p><strong>Item:</strong> {invoiceOrder.crop}</p>
              <p><strong>Qty:</strong> {invoiceOrder.qty} kg</p>
              <p><strong>Total:</strong> ₹{invoiceOrder.total.toLocaleString('en-IN')}</p>
              <p><strong>GST:</strong> 5% included (demo)</p>
              <p><strong>E-Way Bill No:</strong> EW{invoiceOrder.id}</p>
            </div>
            <button type="button" onClick={() => window.print()} className="mt-4 w-full rounded-xl bg-blue-600 py-2 text-sm font-bold text-white">Print</button>
          </div>
        </div>
      )}

      {trackOrder && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A192F] p-4 text-white shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Track Freight</h2>
              <button type="button" onClick={() => setTrackOrder(null)}><X className="h-5 w-5 text-white/60" /></button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Farm: {trackOrder.village}</div>
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amber-400" /> Highway: In transit</div>
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-white/30" /> Buyer Godown: Pending</div>
            </div>
          </div>
        </div>
      )}

      <ChatDrawer open={chatOpen} onClose={() => setChatOpen(false)} chatId={chatId} title={chatTitle} />
    </div>
  )
}