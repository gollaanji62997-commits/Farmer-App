'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Sprout,
  Search,
  Bell,
  MapPin,
  BadgeCheck,
  Gavel,
  FileText,
  Truck,
  ShieldCheck,
  Home as HomeIcon,
  Store,
  ClipboardList,
  Phone,
  ShoppingCart,
  Star,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import RoleAvatar from '@/components/common/RoleAvatar'
import BottomNav from '@/components/home/BottomNav'
import ProfileDialog from '@/components/home/ProfileDialog'
import { Card, SectionHeading, ActionCard } from '@/components/home/ui'
import { useAuthStore } from '@/stores/auth-store'
import { isBuyerVerified, getBuyerRating, hasTimelyPayment } from '@/lib/buyer-trust'
import { loadPoolLots, totalPooled } from '@/lib/group-lots'
import { fetchMarketplaceCrops, type MarketplaceCrop } from '@/lib/crops'
import {
  PaymentMode,
  PAYMENT_MODE_OPTIONS,
  paymentModeLabel,
  saveBidRecord,
} from '@/lib/payment-modes'

type Lot = {
  id: string
  title: string
  village: string
  qty: string
  price: string
  priceNumber: number
  farmer: string
  farmerPhone?: string
  farmerVerified?: boolean
  lat?: number
  lng?: number
  grade: string
  rating: number
  emoji: string
  image?: string
  isPool?: boolean
  farmers?: number
}

const LOTS: Lot[] = [
  {
    id: 'l1',
    title: 'Madanapalle Tomato',
    village: 'Madanapalle, Annamayya',
    qty: '500 kg',
    price: '₹26/kg',
    priceNumber: 26,
    farmer: 'Ramaiah',
    grade: 'Verified Grade A',
    rating: 4.8,
    emoji: '🍅',
  },
  {
    id: 'l2',
    title: 'Kurnool Onion',
    village: 'Kurnool',
    qty: '300 kg',
    price: '₹22/kg',
    priceNumber: 22,
    farmer: 'Narayana',
    grade: 'Verified Grade A',
    rating: 4.6,
    emoji: '🧅',
  },
  {
    id: 'l3',
    title: 'Madanapalle Chilli',
    village: 'Madanapalle, Annamayya',
    qty: '150 kg',
    price: '₹88/kg',
    priceNumber: 88,
    farmer: 'Lakshmi Devi',
    grade: 'Verified Grade A',
    rating: 4.9,
    emoji: '🌶️',
  },
]

const NOTIFICATIONS = [
  { title: 'New harvest lot', detail: 'Ramaiah added 500 kg tomato at ₹26/kg.' },
  { title: 'Bid accepted', detail: 'Your ₹22/kg bid on Kurnool onion was accepted.' },
  { title: 'Truck on the way', detail: 'Order #FF-2041 leaves Madanapalle at 4:00 PM.' },
]

function mandiPerKg(record: any): number {
  if (typeof record?.modal_price_per_kg === 'number') return record.modal_price_per_kg
  if (typeof record?.price_per_kg === 'number') return record.price_per_kg
  if (typeof record?.modal_price === 'number') return Math.round((record.modal_price / 100) * 100) / 100
  return 0
}

function findMandiPrice(cropName: string, records: any[]): number | null {
  const needle = cropName.trim().toLowerCase()
  if (!needle) return null
  for (const r of records) {
    const commodity = String(r?.commodity || '').trim().toLowerCase()
    if (!commodity) continue
    if (commodity === needle) return mandiPerKg(r)
    if (commodity.includes(needle) || needle.includes(commodity)) return mandiPerKg(r)
  }
  return null
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const toRad = (v: number) => (v * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export default function BuyerView() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const [query, setQuery] = useState('')
  const [pooledLots, setPooledLots] = useState<ReturnType<typeof loadPoolLots>>([])
  const [liveCrops, setLiveCrops] = useState<MarketplaceCrop[]>([])
  const [mandiRecords, setMandiRecords] = useState<any[]>([])
  const [buyerCoords, setBuyerCoords] = useState<{ lat: number; lng: number } | null>(null)
  useEffect(() => {
    setPooledLots(loadPoolLots())
    fetchMarketplaceCrops()
      .then((data) => setLiveCrops(data))
      .catch((err) => console.error('buyer live crops load error:', err))
    fetch('/api/mandi?state=Andhra%20Pradesh', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { if (d && Array.isArray(d.records)) setMandiRecords(d.records) })
      .catch(() => {})
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setBuyerCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {},
      )
    }
  }, [])
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifyOpen, setNotifyOpen] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [bidModalOpen, setBidModalOpen] = useState(false)
  const [selectedLot, setSelectedLot] = useState<Lot | null>(null)
  const [bidType, setBidType] = useState<'bid' | 'buy'>('bid')
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('cash_farm_gate')
  const [savingBid, setSavingBid] = useState(false)
  const [bidAmount, setBidAmount] = useState('')
  const [buyQty, setBuyQty] = useState('1')

  const liveLots = useMemo<Lot[]>(() => {
    return liveCrops.map((crop) => ({
      id: String(crop.id),
      title: crop.crop_name,
      village: crop.village || crop.location || '',
      qty: `${Number(crop.quantity_kg)} kg`,
      price: `₹${Number(crop.price_per_kg)}/kg`,
      priceNumber: Number(crop.price_per_kg) || 0,
      farmer: crop.farmer_display_name,
      farmerPhone: crop.farmer_phone,
      farmerVerified: crop.farmer_verified === true,
      lat: crop.lat ?? crop.latitude,
      lng: crop.lng ?? crop.longitude,
      grade: 'Verified Grade A',
      rating: Number(crop.average_rating || 0),
      emoji: '🌾',
      image: crop.image_url || undefined,
    }))
  }, [liveCrops])

  const allLots = useMemo(() => {
    const mappedPools: Lot[] = pooledLots.map((lot) => ({
      id: lot.id,
      title: `${lot.crop} Village Pool Lot`,
      village: lot.village,
      qty: `${totalPooled(lot)} / ${lot.targetQuantity} ${lot.unit}`,
      price: 'Pooled',
      priceNumber: 0,
      farmer: `${lot.contributions.length} farmers`,
      grade: 'Village Pool Lot',
      rating: 0,
      emoji: '🧺',
      isPool: true,
      farmers: lot.contributions.length,
    }))
    const base = liveLots
    return [...mappedPools, ...base]
  }, [pooledLots, liveLots])

  const lots = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allLots
    return allLots.filter(
      (lot) =>
        lot.title.toLowerCase().includes(q) ||
        lot.village.toLowerCase().includes(q) ||
        lot.farmer.toLowerCase().includes(q),
    )
  }, [allLots, query])

  const scrollToLots = () => {
    document.getElementById('lots')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const openBidModal = (lot: Lot, type: 'bid' | 'buy') => {
    setSelectedLot(lot)
    setBidType(type)
    setPaymentMode('cash_farm_gate')
    setBidAmount('')
    setBuyQty('1')
    setBidModalOpen(true)
  }

  const currentPrice = parseFloat(String(selectedLot?.price || '').replace(/[^0-9.]/g, '')) || 0

  const confirmBid = async () => {
    if (!selectedLot) return
    if (bidType === 'bid') {
      const amt = parseFloat(bidAmount)
      if (!amt || amt <= currentPrice) {
        setNote(`Bid must be greater than current price ₹${currentPrice}/kg.`)
        return
      }
    }
    const qty = Math.max(1, parseFloat(buyQty) || 1)
    setSavingBid(true)
    const record = {
      id: `bid-${Date.now()}`,
      lotId: selectedLot.id,
      lotTitle: selectedLot.title,
      type: bidType,
      paymentMode,
      createdAt: new Date().toISOString(),
    }
    try {
      const { supabase, isSupabaseConfigured } = await import('@/lib/supabase')
      if (bidType === 'bid') {
        await supabase.from('bids').insert({
          id: record.id,
          lot_id: selectedLot.id,
          lot_title: selectedLot.title,
          bid_amount: parseFloat(bidAmount),
          type: bidType,
          payment_mode: paymentMode,
          status: 'open',
          created_at: record.createdAt,
        })
      } else {
                const total = currentPrice * qty
        const orderId = `ord-${Date.now()}`
        let buyerId = user?.id
        if (!buyerId) {
          try {
            const raw = localStorage.getItem('ff_user')
            if (raw) {
              const parsed = JSON.parse(raw)
              buyerId = parsed?.id || parsed?.phone || parsed?.email || parsed?.name
            }
          } catch {
            buyerId = undefined
          }
        }
        const { data: { session: sb } } = await supabase.auth.getSession()
        await fetch('/api/orders/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(sb?.access_token ? { Authorization: `Bearer ${sb.access_token}` } : {}) },
          body: JSON.stringify({
            buyerId,
            rows: [{
              crop_id: String(selectedLot.id),
              buyer_id: buyerId,
              farmer_id: '',
              quantity: qty,
              quantity_kg: qty,
              total_price: total,
              total_amount: total,
              status: 'pending',
              delivery_address: '',
              crop_name: selectedLot.title,
              farmer_name: selectedLot.farmer,
              buyer_name: 'Buyer',
              price_per_kg: currentPrice,
              payment_mode: paymentMode,
            }],
          }),
        })
        try {
          const existing = JSON.parse(localStorage.getItem('freshfarm_orders') || '[]')
          existing.unshift({ id: orderId, buyer_name: 'Buyer', farmer_name: selectedLot.farmer, crop_name: selectedLot.title, quantity_kg: qty, total_amount: total, status: 'PENDING', created_at: record.createdAt })
          localStorage.setItem('freshfarm_orders', JSON.stringify(existing.slice(0, 50)))
        } catch {}
      }
    } catch {
      // fallback to localStorage only
    }
    saveBidRecord(record)
    setNote(
      `${bidType === 'bid' ? 'Bid' : 'Order'} placed for ${selectedLot.title} with ${paymentModeLabel(paymentMode, 'en')}.`,
    )
    setBidModalOpen(false)
    setSavingBid(false)
    if (bidType === 'buy') {
      setTimeout(() => { window.location.href = '/orders' }, 500)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ECFDF5] via-[#F7FEE7] to-[#FFFBEB] pb-28 text-gray-900">
      <header className="mx-auto w-full max-w-3xl px-4 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm">
              <Sprout className="h-5 w-5" />
            </span>
            <p className="truncate text-base font-extrabold tracking-tight text-gray-900">
              FreshFarm <span className="text-[#15803D]">AI</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setNotifyOpen(true)}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition-colors hover:text-[#15803D]"
            >
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
            </button>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label="Open profile"
              className="rounded-full transition-transform active:scale-95"
            >
              <RoleAvatar role="buyer" size={38} />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold tracking-tight text-gray-900">Welcome, Buyer</h1>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-gray-500">
              <MapPin className="h-3 w-3 shrink-0 text-[#15803D]" />
              Ramesh Kumar · Wholesale Trader, Madanapalle
            </p>
          </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
            <ShoppingCart className="h-3 w-3" />
            Buyer
          </span>
          {(user?.id ? isBuyerVerified(user.id) : isBuyerVerified(user?.name || '')) && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
              ✓ Verified Buyer
            </span>
          )}
          {(() => {
            const key = user?.id || user?.name || ''
            const rating = getBuyerRating(key)
            if (rating === null) return null
            return (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                {rating.toFixed(1)} ★{hasTimelyPayment(key) ? ' · Timely Payment' : ''}
              </span>
            )
          })()}
        </div>

        {/* Search */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search crop or village..."
            aria-label="Search crop or village"
            className="w-full rounded-2xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm text-gray-900 shadow-sm outline-none transition-colors placeholder:text-gray-400 focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
          />
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl space-y-5 px-4 pt-4">
        {note && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            <span>{note}</span>
            <button type="button" onClick={() => setNote(null)} className="text-[10px] font-bold underline">
              Close
            </button>
          </div>
        )}

        {/* Live harvest lots */}
        <section id="lots" className="scroll-mt-4">
          <SectionHeading
            title="Live Harvest Lots"
            action={
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-gray-500">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                {lots.length} lots live
              </span>
            }
          />

          {lots.length === 0 ? (
            <Card className="p-6 text-center text-sm text-gray-500">No lots match your search.</Card>
          ) : (
            <div className="space-y-3">
              {lots.map((lot) => (
                <Card key={lot.id} className="p-3.5">
                  <div className="flex items-start gap-3">
                    {lot.image ? (
                      <img src={lot.image} alt={lot.title} className="h-14 w-14 shrink-0 rounded-2xl object-cover border border-gray-100" />
                    ) : (
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F7FAF7] text-2xl">
                        {lot.emoji}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-gray-900">{lot.title}</p>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-gray-500">
                            <MapPin className="h-3 w-3 shrink-0 text-gray-400" />
                            రైతు: {lot.farmer} | ఊరు: {lot.village || '—'}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-lg font-extrabold leading-none tracking-tight text-[#15803D]">
                            {lot.price}
                          </p>
                          <p className="mt-1 text-[10px] font-medium text-gray-500">{lot.qty}</p>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {lot.lat != null && lot.lng != null && buyerCoords && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                            <MapPin className="h-3 w-3" />
                            {haversineKm(buyerCoords.lat, buyerCoords.lng, lot.lat, lot.lng).toFixed(1)} km
                          </span>
                        )}
                        {lot.farmerVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Verified Farmer ✓
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                          <BadgeCheck className="h-3 w-3" />
                          {lot.grade}
                        </span>
                        {lot.isPool && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                            Village Pool Lot · {lot.farmers} farmers · {lot.qty}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                          <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                          {lot.rating}
                        </span>
                        <span className="text-[10px] text-gray-500">by {lot.farmer}</span>
                      </div>
                    </div>
                  </div>

                  {!lot.isPool && (
                    <div className="mt-2">
                      {(() => {
                        const mandiPrice = findMandiPrice(lot.title, mandiRecords)
                        if (mandiPrice !== null && mandiPrice > 0) {
                          const diff = mandiPrice - lot.priceNumber
                          return (
                            <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[10px] space-y-0.5">
                              <p className="font-semibold text-amber-800">
                                మండి హోల్‌సేల్ ధర (Wholesale Price): ₹{mandiPrice.toFixed(2)}/kg
                              </p>
                              <p className="font-semibold text-emerald-700">
                                రైతు డైరెక్ట్ ధర (Farmer Direct): ₹{lot.priceNumber.toFixed(2)}/kg
                              </p>
                              {diff > 0 && (
                                <p className="font-bold text-emerald-700">
                                  {`మండి కంటే ₹${diff.toFixed(2)}/kg తక్కువ — దళారులు లేరు`}
                                </p>
                              )}
                            </div>
                          )
                        }
                        return (
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[10px] font-bold text-emerald-700">
                            దళారులు లేరు — 100% నేరుగా రైతుకే (No Middlemen — Direct from Farmer)
                          </div>
                        )
                      })()}
                    </div>
                  )}

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => openBidModal(lot, 'bid')}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#15803D] px-2 py-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#166534]"
                    >
                      <Gavel className="h-3.5 w-3.5" />
                      Bid Now
                    </button>
                    <button
                      type="button"
                      onClick={() => openBidModal(lot, 'buy')}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-2.5 text-[11px] font-bold text-[#15803D] transition-colors hover:bg-emerald-100"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Direct Order (నేరుగా ఆర్డర్ చేయండి)
                    </button>
                    {(() => {
                      const phoneDigits = String(lot.farmerPhone || '').replace(/\D/g, '')
                      const wa = phoneDigits
                        ? `https://wa.me/91${phoneDigits.length === 12 && phoneDigits.startsWith('91') ? phoneDigits.slice(2) : phoneDigits.length > 10 ? phoneDigits.slice(-10) : phoneDigits}?text=${encodeURIComponent(`Hello, I want to buy ${lot.title} (${lot.qty}) at ${lot.price}.`)}`
                        : ''
                      const maps = lot.lat != null && lot.lng != null
                        ? `https://www.google.com/maps/search/?api=1&query=${lot.lat},${lot.lng}`
                        : lot.village
                        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lot.village)}`
                        : ''
                      if (!wa && !maps) return null
                      return (
                        <div className="col-span-3 grid grid-cols-2 gap-2">
                          {wa && (
                            <a
                              href={wa}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1 rounded-xl border border-green-200 bg-green-50 px-2 py-2.5 text-[11px] font-bold text-green-700 transition-colors hover:bg-green-100"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                          )}
                          {maps && (
                            <a
                              href={maps}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-2 py-2.5 text-[11px] font-bold text-gray-700 transition-colors hover:bg-gray-50"
                            >
                              <MapPin className="h-3.5 w-3.5" />
                              Map
                            </a>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* 2x2 actions */}
        <section>
          <SectionHeading title="Tools" />
          <div className="grid grid-cols-2 gap-3">
            <ActionCard
              icon={Gavel}
              title="Live Bids"
              subtitle="Track your open bids"
              tone="green"
              onClick={() => router.push('/bids')}
            />
            <ActionCard
              icon={FileText}
              title="My Orders & Invoices"
              subtitle="Past orders and bills"
              tone="amber"
              onClick={() => router.push('/orders')}
            />
            <ActionCard
              icon={Truck}
              title="Logistics Tracking"
              subtitle="Follow your trucks live"
              tone="blue"
              onClick={() => router.push('/logistics')}
            />
            <ActionCard
              icon={ShieldCheck}
              title="Verified Farmers"
              subtitle="Check farmer KYC and grade"
              tone="violet"
              onClick={() => router.push('/farmers')}
            />
          </div>
        </section>


      </main>

      <Dialog open={bidModalOpen} onOpenChange={setBidModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle>{bidType === 'bid' ? 'Place Bid' : 'Buy Now'}{selectedLot ? ` · ${selectedLot.title}` : ''}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {bidType === 'bid' ? (
              <div>
                <label className="text-xs text-gray-600">Bid amount (₹/kg) — must be &gt; ₹{currentPrice}</label>
                <input type="number" value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 text-sm" placeholder="Enter bid amount" />
              </div>
            ) : (
              <div>
                <label className="text-xs text-gray-600">Quantity (kg)</label>
                <input type="number" value={buyQty} onChange={(e) => setBuyQty(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 text-sm" placeholder="Quantity in kg" />
                <p className="mt-1 text-xs text-gray-500">Total: ₹{(currentPrice * (parseFloat(buyQty) || 0)).toFixed(0)}</p>
              </div>
            )}
            <p className="text-xs text-gray-500">Select how you will pay the farmer.</p>
            <div className="space-y-2">
              {PAYMENT_MODE_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${
                    paymentMode === opt.value ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 bg-white hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMode"
                    value={opt.value}
                    checked={paymentMode === opt.value}
                    onChange={() => setPaymentMode(opt.value)}
                    className="h-4 w-4"
                  />
                  <span className="text-sm font-medium text-gray-800">{opt.labelEn}</span>
                </label>
              ))}
            </div>
            <Button type="button" className="w-full" onClick={confirmBid} disabled={savingBid}>
              {savingBid ? 'Saving...' : bidType === 'bid' ? 'Confirm Bid' : 'Confirm Purchase'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <BottomNav
        tabs={[
          {
            key: 'home',
            label: 'Home',
            icon: HomeIcon,
            active: true,
            onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
          },
          { key: 'browse', label: 'Browse', icon: Store, onClick: scrollToLots },
          { key: 'bids', label: 'Live Bids', icon: Gavel, onClick: scrollToLots },
          {
            key: 'orders',
            label: 'Orders',
            icon: ClipboardList,
            onClick: () => router.push('/orders'),
          },
          { key: 'profile', label: 'Profile', avatarRole: 'buyer', onClick: () => setProfileOpen(true) },
        ]}
      />

      <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />

      <Dialog open={notifyOpen} onOpenChange={setNotifyOpen}>
        <DialogContent className="max-w-md rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle>Notifications</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {NOTIFICATIONS.map((item) => (
              <div key={item.title} className="rounded-xl border border-gray-100 bg-[#F7FAF7] p-3">
                <p className="text-sm font-bold text-gray-900">{item.title}</p>
                <p className="mt-0.5 text-xs text-gray-600">{item.detail}</p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
