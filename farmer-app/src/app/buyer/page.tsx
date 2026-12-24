'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Search,
  ShoppingCart,
  Phone,
  X,
  Bell,
  MapPin,
} from 'lucide-react'
import OrderChatDrawer from '@/components/OrderChatDrawer'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth-store'
import { isValidUuid } from '@/lib/utils'

type Lang = 'te' | 'en'

type BuyerListing = {
  id: string
  farmerId?: string
  crop: string
  variety: string
  grade: string
  farmerName: string
  farmerPhone: string
  village: string
  rating: number
  availableKg: number
  pricePerKg: number
  verified: boolean
  escrow: boolean
  truck: boolean
}

const CROPS = ['All', 'Tomato', 'Onion', 'Chilli', 'Paddy', 'Jowar', 'Potato', 'Groundnut']
const CROP_EMOJI: Record<string, string> = {
  Tomato: '🍅', Onion: '🧅', Chilli: '🌶️', Paddy: '🌾', Jowar: '🌾', Potato: '🥔', Groundnut: '🥜',
}

const SEED_LISTINGS: BuyerListing[] = [
  { id: 'b1', crop: 'Tomato', variety: 'Hybrid Tomato', grade: 'Grade A', farmerName: 'Ramesh Naidu', farmerPhone: '9876543210', village: 'Madanapalle', rating: 4.8, availableKg: 2500, pricePerKg: 22, verified: true, escrow: true, truck: false },
  { id: 'b2', crop: 'Chilli', variety: 'Guntur Teja Chilli', grade: 'Grade A', farmerName: 'Siva Reddy', farmerPhone: '9123456789', village: 'Guntur', rating: 4.9, availableKg: 1500, pricePerKg: 165, verified: true, escrow: true, truck: true },
  { id: 'b3', crop: 'Paddy', variety: 'Sonamasuri Paddy', grade: 'Grade A', farmerName: 'Venkateswara Rao', farmerPhone: '9988776655', village: 'Nellore', rating: 4.7, availableKg: 5000, pricePerKg: 24, verified: true, escrow: true, truck: false },
  { id: 'b4', crop: 'Jowar', variety: 'Hybrid Jowar (Sorghum)', grade: 'Grade A', farmerName: 'Lakshmi Narayana', farmerPhone: '9000112233', village: 'Anantapur', rating: 4.8, availableKg: 3000, pricePerKg: 32, verified: true, escrow: true, truck: false },
]
const LISTINGS_KEY = 'ff_listings'
const ORDERS_KEY = 'ff_orders_v2'
const USER_KEY = 'ff_user'

export default function BuyerPage() {
  const router = useRouter()
  const authUser = useAuthStore((s) => s.user)
  const [lang, setLang] = useState<Lang>('te')
  const [buyerName, setBuyerName] = useState('Venkatesh Traders')
  const [listings, setListings] = useState<BuyerListing[]>([])
  const [cropFilter, setCropFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({ verified: false, escrow: false, truck: false })
  const [tab, setTab] = useState<'explore' | 'orders' | 'escrow' | 'profile'>('explore')
  const [orderModal, setOrderModal] = useState<BuyerListing | null>(null)
  const [qty, setQty] = useState<number>(100)
  const [qtyError, setQtyError] = useState('')
  const [receipt, setReceipt] = useState<{ id: string; escrowRef: string; otp: string; total: number } | null>(null)
  const [orderError, setOrderError] = useState('')
  const [chatOpen, setChatOpen] = useState(false)
  const [chatListing, setChatListing] = useState<BuyerListing | null>(null)
  const [notifOpen, setNotifOpen] = useState(false)
  const [orders, setOrders] = useState<any[]>([])

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(USER_KEY)
      if (raw) {
        const u = JSON.parse(raw)
        if (u?.name) setBuyerName(u.name)
      }
    } catch {
      // ignore
    }
    try {
      const raw = localStorage.getItem(LISTINGS_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      if (Array.isArray(parsed) && parsed.length > 0) {
        const mapped: BuyerListing[] = parsed.map((l: any, i: number) => ({
          id: l.id || `ls-${i}`,
          farmerId: l.farmerId || l.farmer_id,
          crop: l.crop || 'Tomato',
          variety: l.variety || l.crop || 'Crop',
          grade: l.grade || 'Grade A',
          farmerName: l.farmerName || 'Farmer',
          farmerPhone: l.farmerPhone || '9000000000',
          village: l.village || 'AP',
          rating: l.rating || 4.7,
          availableKg: l.quantityKg ?? l.availableKg ?? 100,
          pricePerKg: l.pricePerKg || 20,
          verified: l.verified ?? false,
          escrow: l.escrow ?? true,
          truck: l.truck ?? false,
        }))
        setListings([...SEED_LISTINGS, ...mapped.filter((m) => !SEED_LISTINGS.find((s) => s.id === m.id))])
      } else {
        setListings(SEED_LISTINGS)
      }
    } catch {
      setListings(SEED_LISTINGS)
    }
    try {
      const raw = localStorage.getItem(ORDERS_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      if (Array.isArray(parsed)) setOrders(parsed)
    } catch {
      setOrders([])
    }
  }, [])

  const filtered = listings.filter((l) => {
    const cropOk = cropFilter === 'All' || l.crop === cropFilter
    const qOk = !query || l.crop.toLowerCase().includes(query.toLowerCase()) || l.variety.toLowerCase().includes(query.toLowerCase()) || l.farmerName.toLowerCase().includes(query.toLowerCase()) || l.village.toLowerCase().includes(query.toLowerCase())
    const vOk = !filters.verified || l.verified
    const eOk = !filters.escrow || l.escrow
    const tOk = !filters.truck || l.truck
    return cropOk && qOk && vOk && eOk && tOk
  })

  const openOrder = (l: BuyerListing) => {
    setOrderModal(l)
    setQty(100)
    setQtyError('')
  }

  const placeOrder = async () => {
    if (!orderModal) return
    if (qty <= 0) { setQtyError(t('పరిమాణం > 0 ఉండాలి.', 'Quantity must be > 0.')); return }
    if (qty > orderModal.availableKg) { setQtyError(t('అందుబాటులో లేదు.', 'Exceeds available.')); return }
    setOrderError('')
    const buyerId = authUser?.id || (() => { try { const u = JSON.parse(localStorage.getItem('ff_user') || '{}'); return u?.id || u?.phone || u?.email || u?.name } catch { return undefined } })()
    if (!buyerId) {
      setOrderError(t('లాగిన్ అవసరం.', 'Please log in to place an order.'))
      return
    }
    const id = `FF-2026-${Math.floor(1000 + Math.random() * 9000)}`
    const escrowRef = `ESC-${Math.floor(10000 + Math.random() * 90000)}`
    const otp = String(Math.floor(1000 + Math.random() * 9000))
    const total = qty * orderModal.pricePerKg
    const createdAt = new Date().toISOString()
    const order = {
      id,
      escrowRefId: escrowRef,
      crop: orderModal.crop,
      quantityKg: qty,
      pricePerKg: orderModal.pricePerKg,
      totalAmount: total,
      farmerName: orderModal.farmerName,
      buyerName: authUser?.name || buyerName,
      village: orderModal.village,
      createdAt,
      deliveryOtp: otp,
      status: 'Placed',
      timeline: [
        { status: 'Placed', timestamp: createdAt, note: 'Order placed by buyer.' },
      ],
    }
    // Build payload and insert, dropping columns missing from the live DB.
    // Never send the human-readable code (FF-...) or any non-UUID string to a UUID column.
    // Let Supabase auto-generate the UUID primary key and store the code in order_code.
    const basePayload: Record<string, unknown> = {
      order_code: id,
      crop_name: orderModal.crop,
      quantity: qty,
      quantity_kg: qty,
      total_amount: total,
      total_price: total,
      price_per_kg: orderModal.pricePerKg,
      status: 'Placed',
      delivery_address: orderModal.village,
      delivery_otp: otp,
      escrow_ref_id: escrowRef,
      escrow_ref: escrowRef,
      village: orderModal.village,
      buyer_name: authUser?.name || buyerName,
      farmer_name: orderModal.farmerName,
      created_at: createdAt,
    }
    // orders.buyer_id / farmer_id are TEXT columns, so store the logged-in buyer's
    // identifier verbatim (UUID or local id like "u_...") so /buyer/orders can
    // filter by the exact same value. Only UUID-shaped values go to UUID columns.
    if (buyerId) basePayload.buyer_id = String(buyerId)
    if (orderModal.farmerId) basePayload.farmer_id = String(orderModal.farmerId)
    try {
      const currentPayload = { ...basePayload }
      let lastError: any = null
      for (let attempt = 0; attempt < 15; attempt++) {
        const { error } = await supabase.from('orders').insert(currentPayload)
        if (!error) { lastError = null; break }
        lastError = error
        const msg = error.message || ''
        const match =
          msg.match(/Could not find the '([^']+)' column/) ||
          msg.match(/column [^.]*\.(\w+) does not exist/)
        const missingCol = match?.[1]
        if (missingCol && Object.prototype.hasOwnProperty.call(currentPayload, missingCol)) {
          delete currentPayload[missingCol]
          continue
        }
        if (msg.toLowerCase().includes('invalid input syntax for type uuid')) {
          // orders has no client-supplied UUID columns (id is auto-generated);
          // buyer_id/farmer_id/crop_id are TEXT, so do not drop them here.
          const uuidCols: string[] = []
          let removed = false
          for (const col of uuidCols) {
            if (Object.prototype.hasOwnProperty.call(currentPayload, col)) {
              const val = currentPayload[col]
              const isUuid = typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val)
              if (!isUuid) {
                delete currentPayload[col]
                removed = true
              }
            }
          }
          if (removed) continue
        }
        break
      }
      if (lastError) {
        console.error('Supabase order insert error:', lastError)
        setOrderError(lastError.message || 'Failed to place order. Please try again.')
        return
      }
    } catch (err) {
      console.error('Supabase order insert exception:', err)
      setOrderError(err instanceof Error ? err.message : 'Failed to place order.')
      return
    }
    try {
      const map = JSON.parse(localStorage.getItem('ff_order_otps') || '{}')
      map[id] = otp
      localStorage.setItem('ff_order_otps', JSON.stringify(map))
    } catch {
      // ignore
    }
    try {
      const raw = localStorage.getItem(ORDERS_KEY)
      const list = raw ? JSON.parse(raw) : []
      list.unshift(order)
      localStorage.setItem(ORDERS_KEY, JSON.stringify(list))
    } catch {
      // ignore
    }
    // reduce available
    setListings((prev) => prev.map((l) => (l.id === orderModal.id ? { ...l, availableKg: l.availableKg - qty } : l)))
    try {
      const raw = localStorage.getItem(LISTINGS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          const next = parsed.map((l: any) => (l.id === orderModal.id ? { ...l, quantityKg: (l.quantityKg || 0) - qty } : l))
          localStorage.setItem(LISTINGS_KEY, JSON.stringify(next))
        }
      }
    } catch {
      // ignore
    }
    setOrders((prev) => [order, ...prev])
    setOrderModal(null)
    setReceipt({ id, escrowRef, otp, total })
  }

  const openChat = (l: BuyerListing) => {
    setChatListing(l)
    setChatOpen(true)
  }

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-gray-900">
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3 max-w-3xl mx-auto">
          <div>
            <p className="text-sm font-extrabold text-gray-900">FreshFarm AI</p>
            <p className="text-[10px] text-gray-500">Buyer Portal • మధ్యవర్తి లేని రైతు మార్కెట్</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-blue-50 text-blue-700">{buyerName}</span>
            <button type="button" onClick={() => setNotifOpen((o) => !o)} className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600">
              <Bell className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => router.push('/')} className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700">
              {t('లాగౌట్', 'Logout')}
            </button>
          </div>
        </div>
        <div className="px-4 pb-3 max-w-3xl mx-auto flex items-center gap-2 text-xs text-gray-600">
          <MapPin className="h-3 w-3" /> Madanapalle, Andhra Pradesh
        </div>
        {notifOpen && (
          <div className="absolute right-4 top-14 z-40 w-72 rounded-2xl bg-white shadow-lg border border-gray-100 p-3">
            <p className="text-xs font-bold text-gray-900 mb-2">{t('నోటిఫికేషన్స్', 'Notifications')}</p>
            {orders.slice(0, 5).map((o) => (
              <div key={o.id} className="text-xs text-gray-600 py-1 border-b border-gray-50">
                {o.id} • {o.crop} • {o.status}
              </div>
            ))}
            {orders.length === 0 && <p className="text-xs text-gray-400">{t('లేవు', 'None')}</p>}
          </div>
        )}
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5 pb-24">
        {/* Crop strip */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CROPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCropFilter(c)}
              className={`shrink-0 px-3 py-2 rounded-full text-xs font-bold border ${cropFilter === c ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white text-gray-700 border-gray-200'}`}
            >
              {c === 'All' ? t('అన్నీ', 'All') : `${CROP_EMOJI[c]} ${c}`}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('శోధించండి', 'Search crop, farmer, village')}
            className="w-full h-11 rounded-xl border border-gray-200 pl-10 pr-3 text-gray-900"
          />
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'verified', te: '✅ Verified Farmers', en: '✅ Verified Farmers' },
            { key: 'escrow', te: '🛡️ Escrow Protected', en: '🛡️ Escrow Protected' },
            { key: 'truck', te: '🚚 Shared Truck Available', en: '🚚 Shared Truck Available' },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, [f.key]: !prev[f.key as keyof typeof prev] }))}
              className={`px-3 py-2 rounded-full text-xs font-bold border ${(filters as any)[f.key] ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'}`}
            >
              {lang === 'te' ? f.te : f.en}
            </button>
          ))}
        </div>

        {tab === 'explore' && (
          <div className="space-y-3">
            {filtered.map((l) => (
              <div key={l.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{CROP_EMOJI[l.crop] || '🌱'}</span>
                    <div>
                      <p className="text-sm font-extrabold text-gray-900">{l.variety} • {l.grade}</p>
                      <p className="text-xs text-gray-500">{l.farmerName} • {l.village} • ⭐ {l.rating}</p>
                    </div>
                  </div>
                  <span className="text-sm font-extrabold text-[#16A34A]">₹{l.pricePerKg}/kg</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {l.verified && <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">✅ Verified</span>}
                  {l.escrow && <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-purple-100 text-purple-700">🛡️ Escrow Protected</span>}
                  {l.truck && <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-blue-100 text-blue-700">🚚 Shared Truck Available</span>}
                </div>
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span>{t('అందుబాటు', 'Available')}: {l.availableKg} kg</span>
                  <span>{t('లాట్ వాల్యూ', 'Lot Value')}: ₹{(l.availableKg * l.pricePerKg).toLocaleString()}</span>
                </div>
                <div className="flex gap-2">
                  <a href={`tel:${l.farmerPhone}`} className="flex-1 h-10 rounded-full border border-gray-200 text-gray-700 text-xs font-bold inline-flex items-center justify-center gap-1">
                    <Phone className="h-3 w-3" /> {t('కాల్', 'Call Farmer')}
                  </a>
                  <button type="button" onClick={() => openChat(l)} className="flex-1 h-10 rounded-full border border-gray-200 text-gray-700 text-xs font-bold inline-flex items-center justify-center gap-1">
                    🎙️ {t('వాయిస్ చాట్', 'Voice Chat')}
                  </button>
                  <button type="button" onClick={() => openOrder(l)} className="flex-1 h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold">
                    🛒 {t('కొను', 'Buy Now')}
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                {t('లిస్టింగ్స్ లేవు.', 'No listings.')}
              </div>
            )}
          </div>
        )}

        {tab === 'escrow' && (
          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-2">
                <p className="text-sm font-extrabold text-gray-900">{o.id}</p>
                <p className="text-xs text-gray-500">{o.crop} • {o.quantityKg} kg • ₹{o.totalAmount}</p>
                <p className="text-xs text-gray-500">Escrow Ref: {o.escrowRefId}</p>
                <p className="text-xs text-gray-500">OTP: {o.deliveryOtp}</p>
                <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-purple-100 text-purple-700">{o.status}</span>
              </div>
            ))}
            {orders.length === 0 && (
              <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                {t('ఆర్డర్లు లేవు.', 'No orders.')}
              </div>
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 space-y-2">
            <p className="text-sm font-extrabold text-gray-900">{buyerName}</p>
            <p className="text-xs text-gray-500">Buyer • Madanapalle, Andhra Pradesh</p>
          </div>
        )}
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-100">
        <div className="max-w-3xl mx-auto flex">
          {[
            { key: 'explore', te: 'Explore', en: 'Explore' },
            { key: 'orders', te: 'My Orders', en: 'My Orders' },
            { key: 'escrow', te: 'Escrow Payments', en: 'Escrow Payments' },
            { key: 'profile', te: 'Profile', en: 'Profile' },
          ].map((n) => (
            <button
              key={n.key}
              type="button"
              onClick={() => {
                if (n.key === 'orders') router.push('/orders')
                else setTab(n.key as any)
              }}
              className={`flex-1 py-3 text-xs font-bold ${tab === n.key ? 'text-[#2563EB]' : 'text-gray-500'}`}
            >
              {n.en}
            </button>
          ))}
        </div>
      </nav>

      {/* Order modal */}
      {orderModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('ఆర్డర్', 'Place Order')}</p>
              <button type="button" onClick={() => setOrderModal(null)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600">{orderModal.variety} • ₹{orderModal.pricePerKg}/kg</p>
            <div className="flex gap-2">
              {[100, 500, 1000].map((q) => (
                <button key={q} type="button" onClick={() => setQty(q)} className={`flex-1 h-9 rounded-full text-xs font-bold border ${qty === q ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'}`}>
                  {q} kg
                </button>
              ))}
              <button type="button" onClick={() => setQty(orderModal.availableKg)} className={`flex-1 h-9 rounded-full text-xs font-bold border ${qty === orderModal.availableKg ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'}`}>
                {t('ఫుల్', 'Full Lot')}
              </button>
            </div>
            <input type="number" value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            {qtyError && <p className="text-sm text-red-600">{qtyError}</p>}
            {orderError && <p className="text-sm text-red-600">{orderError}</p>}
            <div className="rounded-xl bg-gray-50 p-3 text-xs space-y-1">
              <p>{qty} kg × ₹{orderModal.pricePerKg}/kg = ₹{qty * orderModal.pricePerKg}</p>
              <p>{t('ప్లాట్‌ఫార్మ్ ఫీ', 'Platform Fee')}: ₹0 (Zero Middleman)</p>
            </div>
            <button type="button" onClick={placeOrder} className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold">
              {t('Escrow లో లాక్ చేసి ఆర్డర్ చేయండి', 'Lock Payment in Escrow & Place Order')}
            </button>
          </div>
        </div>
      )}

      {/* Receipt modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <p className="text-sm font-extrabold text-gray-900">{t('ఆర్డర్ కన్ఫర్మేషన్', 'Order Confirmation')}</p>
            <p className="text-xs text-gray-600">Order ID: {receipt.id}</p>
            <p className="text-xs text-gray-600">Escrow Ref: {receipt.escrowRef}</p>
            <p className="text-xs text-gray-600">OTP: {receipt.otp}</p>
            <p className="text-xs text-gray-600">{t('మొత్తం', 'Total')}: ₹{receipt.total}</p>
            <button type="button" onClick={() => { router.push('/orders'); router.refresh() }} className="w-full h-10 rounded-full bg-[#2563EB] text-white text-xs font-bold">
              {t('My Orders లో చూడండి', 'View in My Orders →')}
            </button>
            <button type="button" onClick={() => setReceipt(null)} className="w-full h-10 rounded-full border border-gray-200 text-gray-700 text-xs font-bold">
              {t('సరే', 'OK')}
            </button>
          </div>
        </div>
      )}

      {/* Chat drawer */}
      {chatOpen && chatListing && (
        <OrderChatDrawer
          isOpen={true}
          onClose={() => setChatOpen(false)}
          orderId={`FF-2026-${chatListing.id}`}
          cropName={chatListing.crop}
          counterpartyName={chatListing.farmerName}
          counterpartyPhone={chatListing.farmerPhone}
          userRole="buyer"
        />
      )}
    </div>
  )
}
