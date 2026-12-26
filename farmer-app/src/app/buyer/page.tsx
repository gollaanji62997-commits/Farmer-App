'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  ShoppingCart,
  Phone,
  X,
  MapPin,
  Menu,
  LogOut,
  ClipboardList,
  Star,
  Heart,
  HelpCircle,
  Package,
  ShieldCheck,
  User,
  Compass,
} from 'lucide-react'
import OrderChatDrawer from '@/components/OrderChatDrawer'
import { useAuthStore } from '@/stores/auth-store'
import { useCartStore } from '@/stores/cart-store'
import { supabase } from '@/lib/supabase'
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

const CROPS = ['All', 'Tomato', 'Onion', 'Chilli', 'Jowar', 'Paddy']
const CROP_EMOJI: Record<string, string> = {
  Tomato: '🍅', Onion: '🧅', Chilli: '🌶️', Paddy: '🌾', Jowar: '🌾', Potato: '🥔', Groundnut: '🥜',
}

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
  const [drawerOpen, setDrawerOpen] = useState(false)
  const cartItems = useCartStore((s) => s.items)
  const cartCount = (Array.isArray(cartItems) ? cartItems : []).reduce((sum, i: any) => sum + (i.quantity || 1), 0)
  const buyerId = authUser?.id || (() => { try { const u = JSON.parse(localStorage.getItem('ff_user') || '{}'); return u?.id || u?.phone || u?.email || u?.name } catch { return undefined } })()
  const [orderModal, setOrderModal] = useState<BuyerListing | null>(null)
  const [qty, setQty] = useState<number>(100)
  const [qtyError, setQtyError] = useState('')
  const [receipt, setReceipt] = useState<{ id: string; otp: string; total: number; emailSent?: boolean; emailError?: string; buyerEmail?: string } | null>(null)
  const [placing, setPlacing] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [chatOpen, setChatOpen] = useState(false)
  const [chatListing, setChatListing] = useState<BuyerListing | null>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [profile, setProfile] = useState<any>(null)
  const [addresses, setAddresses] = useState<any[]>([])
  const [profileStats, setProfileStats] = useState({ orders: 0, escrow: 0, reviews: 0 })
  const [profileModal, setProfileModal] = useState(false)
  const [addressModal, setAddressModal] = useState(false)
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', village: '' })
  const [addressForm, setAddressForm] = useState({ label: '', address: '' })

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
    // Fetch live listings from Supabase crops table.
    const loadListings = async () => {
      try {
        const { data, error } = await supabase.from('crops').select('*').order('created_at', { ascending: false })
        if (error || !Array.isArray(data)) {
          setListings([])
          return
        }
        const mapped: BuyerListing[] = data.map((c: any) => ({
          id: String(c.id),
          farmerId: c.farmer_id ? String(c.farmer_id) : undefined,
          crop: String(c.crop_name || c.category || 'Crop'),
          variety: String(c.crop_name || 'Crop'),
          grade: String(c.grade || 'Grade A'),
          farmerName: String(c.farmer_name || 'Farmer'),
          farmerPhone: '9000000000',
          village: String(c.village || c.location || ''),
          rating: Number(c.rating) || 4.7,
          availableKg: Number(c.quantity_kg ?? 0),
          pricePerKg: Number(c.price_per_kg ?? 0),
          verified: false,
          escrow: true,
          truck: false,
        }))
        setListings(mapped)
      } catch {
        setListings([])
      }
    }
    void loadListings()
    try {
      const raw = localStorage.getItem(ORDERS_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      if (Array.isArray(parsed)) setOrders(parsed)
    } catch {
      setOrders([])
    }
    void loadProfileData()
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
    if (!orderModal || placing) return
    if (qty <= 0) { setQtyError(t('పరిమాణం > 0 ఉండాలి.', 'Quantity must be > 0.')); return }
    if (qty > orderModal.availableKg) { setQtyError(t('అందుబాటులో లేదు.', 'Exceeds available.')); return }
    setOrderError('')
    const buyerId = authUser?.id || (() => { try { const u = JSON.parse(localStorage.getItem('ff_user') || '{}'); return u?.id || u?.phone || u?.email || u?.name } catch { return undefined } })()
    if (!buyerId) {
      setOrderError(t('లాగిన్ అవసరం.', 'Please log in to place an order.'))
      return
    }
    setPlacing(true)
    let orderId = ''
    const escrowRef = `ESC-${Math.floor(10000 + Math.random() * 90000)}`
    const total = qty * orderModal.pricePerKg
    const createdAt = new Date().toISOString()
    let otp = String(Math.floor(1000 + Math.random() * 9000))
    let emailSent = false
    let emailError: string | undefined
    let sp: { access_token?: string; user?: { email?: string | null } } | null = null
    try {
      const { data } = await supabase.auth.getSession()
      sp = data?.session ?? null
    } catch {
      sp = null
    }
    const buyerEmail = authUser?.email || sp?.user?.email || (() => { try { const u = JSON.parse(localStorage.getItem('ff_user') || '{}'); return u?.email } catch { return undefined } })()
    const order = {
      id: orderId,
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
    try {
      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(sp?.access_token ? { Authorization: `Bearer ${sp.access_token}` } : {}) },
        body: JSON.stringify({
          buyerId,
          buyerEmail,
          buyerName: authUser?.name || buyerName,
          rows: [{
            crop_id: '',
            buyer_id: buyerId,
            buyer_email: buyerEmail,
            farmer_id: orderModal.farmerId,
            quantity: qty,
            quantity_kg: qty,
            total_price: total,
            total_amount: total,
            status: 'Placed',
            delivery_address: orderModal.village,
            crop_name: orderModal.crop,
            farmer_name: orderModal.farmerName,
            buyer_name: authUser?.name || buyerName,
            price_per_kg: orderModal.pricePerKg,
            village: orderModal.village,
            payment_mode: 'COD',
          }],
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) {
        setOrderError((data && data.error) || 'Could not place order.')
        setPlacing(false)
        return
      }
      if (Array.isArray(data.orders) && data.orders[0]) {
        if (data.orders[0].id) orderId = String(data.orders[0].id)
        if (data.orders[0].delivery_otp) {
          otp = String(data.orders[0].delivery_otp)
          order.deliveryOtp = otp
        }
        emailSent = Boolean(data.orders[0].emailSent)
        emailError = data.orders[0].emailError
      }
      if (orderId) order.id = orderId
    } catch (err) {
      console.error('Order create error:', err)
      setOrderError('Could not place order.')
      setPlacing(false)
      return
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
    // Reduce available quantity in Supabase (best effort).
    if (orderModal?.id) {
      const newQty = Math.max(0, orderModal.availableKg - qty)
      void supabase.from('crops').update({ quantity_kg: newQty }).eq('id', orderModal.id)
    }
    setOrders((prev) => [order, ...prev])
    setOrderModal(null)
    setReceipt({ id: orderId || order.id, otp, total, emailSent, emailError, buyerEmail })
    setPlacing(false)
  }

  const loadProfileData = async () => {
    try {
      if (buyerId) {
        const { data } = await supabase.from('profiles').select('*').eq('id', buyerId).maybeSingle()
        setProfile(data)
        setProfileForm({ name: data?.full_name || data?.name || buyerName, phone: data?.phone || '', village: data?.village || '' })
      }
      if (buyerId) {
        const { count: orderCount } = await supabase.from('orders').select('id', { count: 'exact', head: true }).eq('buyer_id', buyerId)
        const { count: reviewCount } = await supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('buyer_id', buyerId)
        setProfileStats({ orders: orderCount || 0, escrow: 0, reviews: reviewCount || 0 })
        const { data: addrData } = await supabase.from('buyer_addresses').select('*').eq('buyer_id', buyerId)
        setAddresses(addrData || [])
      }
    } catch {
      // ignore
    }
  }

  const saveProfileChanges = async () => {
    if (!buyerId) return
    try {
      await supabase.from('profiles').upsert({ id: buyerId, full_name: profileForm.name, phone: profileForm.phone, village: profileForm.village })
      setProfileModal(false)
      await loadProfileData()
    } catch {
      // ignore
    }
  }

  const saveNewAddress = async () => {
    if (!buyerId) return
    try {
      await supabase.from('buyer_addresses').insert({ buyer_id: buyerId, label: addressForm.label, address: addressForm.address })
      setAddressModal(false)
      setAddressForm({ label: '', address: '' })
      await loadProfileData()
    } catch {
      // ignore
    }
  }

  const deleteAddress = async (id: any) => {
    try {
      await supabase.from('buyer_addresses').delete().eq('id', id)
      await loadProfileData()
    } catch {
      // ignore
    }
  }

  const openChat = (l: BuyerListing) => {
    setChatListing(l)
    setChatOpen(true)
  }

  const logout = () => { try { localStorage.removeItem('ff_user') } catch {} router.replace('/login') }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Side drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setDrawerOpen(false)}>
          <div className="absolute left-0 top-0 h-full w-72 max-w-[80%] bg-white shadow-xl p-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <p className="text-base font-bold text-[#1E3A8A]">Buyer Menu</p>
              <button type="button" onClick={() => setDrawerOpen(false)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-[#E2E8F0]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="space-y-1">
              {[
                { label: 'Order History', icon: ClipboardList, onClick: () => { setDrawerOpen(false); router.push('/buyer/history') } },
                { label: 'My Reviews', icon: Star, onClick: () => { setDrawerOpen(false); router.push('/buyer/reviews') } },
                { label: 'Saved Farmers', icon: Heart, onClick: () => { setDrawerOpen(false); router.push('/farmers') } },
                { label: 'Help', icon: HelpCircle, onClick: () => { setDrawerOpen(false); router.push('/chat') } },
                { label: 'Logout', icon: LogOut, onClick: () => { setDrawerOpen(false); logout() } },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-gray-700 hover:bg-[#EEF2FF] hover:text-[#1E3A8A] transition-colors text-sm font-medium"
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Fixed top header */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-[#1E3A8A] text-white">
        <div className="flex items-center justify-between px-4 py-3">
          <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Menu" className="h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-white/10">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1 text-center">
            <p className="text-base font-bold">Buyer Marketplace</p>
            <p className="text-[10px] text-white/80">Madanapalle, AP</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => router.push('/buyer/cart')} aria-label="Cart" className="relative h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-white/10">
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-white text-[#1E3A8A] text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
            <button type="button" onClick={logout} aria-label="Logout" className="h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-white/10">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[430px] mx-auto px-4 pt-20 pb-28 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('శోధించండి', 'Search crop, farmer, village')}
            className="w-full h-11 rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-3 text-[#0F172A] shadow-sm focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* Crop filter tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {CROPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCropFilter(c)}
              className={`shrink-0 px-3 py-2 rounded-full text-xs font-bold border ${cropFilter === c ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white text-gray-700 border-[#E2E8F0]'}`}
            >
              {c === 'All' ? t('అన్నీ', 'All') : `${CROP_EMOJI[c]} ${c}`}
            </button>
          ))}
        </div>

        {/* Trust chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { key: 'verified', te: 'Verified Farmers', en: 'Verified Farmers', active: 'bg-[#166534] text-white border-[#166534]' },
            { key: 'escrow', te: 'Escrow Protected', en: 'Escrow Protected', active: 'bg-[#3730A3] text-white border-[#3730A3]' },
            { key: 'truck', te: 'Shared Truck Available', en: 'Shared Truck Available', active: 'bg-[#92400E] text-white border-[#92400E]' },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, [f.key]: !prev[f.key as keyof typeof prev] }))}
              className={`shrink-0 px-3 py-2 rounded-full text-xs font-bold border ${(filters as any)[f.key] ? f.active : 'bg-white text-gray-700 border-[#E2E8F0]'}`}
            >
              {lang === 'te' ? f.te : f.en}
            </button>
          ))}
        </div>

        {tab === 'explore' && (
          <div className="space-y-3">
            {filtered.map((l) => (
              <div key={l.id} className="rounded-2xl bg-white p-4 shadow-sm border border-[#E2E8F0] space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {l.verified && <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-[#DCFCE7] text-[#166534]">Verified</span>}
                  {l.escrow && <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-[#EEF2FF] text-[#3730A3]">Escrow Protected</span>}
                  {l.truck && <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-[#FEF3C7] text-[#92400E]">Shared Truck</span>}
                  <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-[#F1F5F9] text-[#475569]">{l.grade}</span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-[#0F172A] break-words">{l.variety}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{l.farmerName} • {l.village} • ⭐ {l.rating}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-lg font-extrabold text-[#1E3A8A]">₹{l.pricePerKg}/kg</p>
                    <p className="text-[10px] text-gray-500">{l.availableKg} kg</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span>{t('అందుబాటు', 'Available')}: {l.availableKg} kg</span>
                  <span>{t('లాట్ వాల్యూ', 'Lot Value')}: ₹{(l.availableKg * l.pricePerKg).toLocaleString()}</span>
                </div>
                <div className="flex gap-2">
                  <a href={`tel:${l.farmerPhone}`} className="flex-1 h-10 rounded-lg border border-[#E2E8F0] text-gray-700 text-xs font-bold inline-flex items-center justify-center gap-1 bg-white">
                    <Phone className="h-3 w-3" /> {t('కాల్', 'Call')}
                  </a>
                  <button type="button" onClick={() => openChat(l)} className="flex-1 h-10 rounded-lg border border-[#E2E8F0] text-gray-700 text-xs font-bold inline-flex items-center justify-center gap-1 bg-white">
                    🎙️ {t('వాయిస్ చాట్', 'Voice Chat')}
                  </button>
                  <button type="button" onClick={() => openOrder(l)} className="flex-1 h-10 rounded-lg bg-[#1E3A8A] text-white text-xs font-bold">
                    🛒 {t('కొను', 'Buy Now')}
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                {t('ప్రస్తుతం పంటలు అందుబాటులో లేవు', 'No crops available right now.')}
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
          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-5 shadow-sm border border-[#E2E8F0] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-extrabold text-[#0F172A]">{profile?.full_name || profile?.name || buyerName}</p>
                  <p className="text-xs text-gray-500">Buyer • {profile?.village || 'Madanapalle'}, Andhra Pradesh</p>
                </div>
                <button type="button" onClick={() => setProfileModal(true)} className="h-9 px-3 rounded-full bg-[#1E3A8A] text-white text-xs font-bold">Edit</button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-gray-50 p-3"><p className="text-lg font-extrabold text-[#1E3A8A]">{profileStats.orders}</p><p className="text-[10px] text-gray-500">Total Orders</p></div>
                <div className="rounded-xl bg-gray-50 p-3"><p className="text-lg font-extrabold text-[#1E3A8A]">{profileStats.escrow}</p><p className="text-[10px] text-gray-500">Active Escrow</p></div>
                <div className="rounded-xl bg-gray-50 p-3"><p className="text-lg font-extrabold text-[#1E3A8A]">{profileStats.reviews}</p><p className="text-[10px] text-gray-500">Reviews</p></div>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-sm border border-[#E2E8F0] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-extrabold text-[#0F172A]">Saved Addresses</p>
                <button type="button" onClick={() => setAddressModal(true)} className="h-8 px-3 rounded-full bg-[#1E3A8A] text-white text-xs font-bold">Add</button>
              </div>
              {addresses.length === 0 && <p className="text-xs text-gray-500">No saved addresses.</p>}
              {addresses.map((a: any) => (
                <div key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 p-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0F172A]">{a.label}</p>
                    <p className="text-xs text-gray-500 truncate">{a.address}</p>
                  </div>
                  <button type="button" onClick={() => deleteAddress(a.id)} className="text-xs font-bold text-red-600">Delete</button>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-sm border border-[#E2E8F0] space-y-2">
              <p className="text-sm font-extrabold text-[#0F172A]">Support</p>
              <div className="flex gap-2">
                <a href={`https://wa.me/${process.env.NEXT_PUBLIC_SUPPORT_PHONE || '919000000000'}?text=${encodeURIComponent('నమస్కారం FreshFarm AI సపోర్ట్, నాకు సహాయం కావాలి.')}`} className="flex-1 h-10 rounded-full bg-[#25D366] text-white text-xs font-bold inline-flex items-center justify-center">WhatsApp</a>
                <a href={`tel:+${process.env.NEXT_PUBLIC_SUPPORT_PHONE || '919000000000'}`} className="flex-1 h-10 rounded-full bg-[#1E3A8A] text-white text-xs font-bold inline-flex items-center justify-center">Call</a>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 bg-white border-t border-[#E2E8F0] pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4">
          {[
            { key: 'explore', label: 'Explore', icon: Compass },
            { key: 'orders', label: 'My Orders', icon: Package },
            { key: 'escrow', label: 'Escrow', icon: ShieldCheck },
            { key: 'profile', label: 'Profile', icon: User },
          ].map((n) => (
            <button
              key={n.key}
              type="button"
              onClick={() => {
                if (n.key === 'orders') router.push('/orders')
                else setTab(n.key as any)
              }}
              className={`flex flex-col items-center gap-1 py-2 text-[10px] font-bold ${tab === n.key ? 'text-[#1E3A8A]' : 'text-gray-500'}`}
            >
              <n.icon className="h-5 w-5" />
              {n.label}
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
            <button type="button" onClick={placeOrder} disabled={placing} className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold disabled:opacity-50">
              {placing ? t('పంపుతోంది...', 'Placing...') : t('Escrow లో లాక్ చేసి ఆర్డర్ చేయండి', 'Lock Payment in Escrow & Place Order')}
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
            {receipt.emailSent ? (
              <p className="text-xs text-emerald-700">4-అంకెల డెలివరీ OTP మీ ఇమెయిల్ ({receipt.buyerEmail}) కు పంపబడింది.</p>
            ) : (
              <>
                <p className="text-xs text-red-600">ఆర్డర్ నమోదైంది, మెయిల్ పంపలేకపోయాం</p>
                {receipt.emailError && <p className="text-xs text-gray-500">{receipt.emailError}</p>}
              </>
            )}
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

      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <p className="text-sm font-extrabold text-gray-900">Edit Profile</p>
            <input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} placeholder="Name" className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Phone" className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={profileForm.village} onChange={(e) => setProfileForm({ ...profileForm, village: e.target.value })} placeholder="Village" className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <button type="button" onClick={() => void saveProfileChanges()} className="w-full h-11 rounded-full bg-[#1E3A8A] text-white font-bold">Save</button>
            <button type="button" onClick={() => setProfileModal(false)} className="w-full h-10 rounded-full border border-gray-200 text-gray-700 text-xs font-bold">Cancel</button>
          </div>
        </div>
      )}

      {addressModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <p className="text-sm font-extrabold text-gray-900">Add Address</p>
            <input value={addressForm.label} onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })} placeholder="Label" className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={addressForm.address} onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })} placeholder="Address" className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <button type="button" onClick={() => void saveNewAddress()} className="w-full h-11 rounded-full bg-[#1E3A8A] text-white font-bold">Save</button>
            <button type="button" onClick={() => setAddressModal(false)} className="w-full h-10 rounded-full border border-gray-200 text-gray-700 text-xs font-bold">Cancel</button>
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
