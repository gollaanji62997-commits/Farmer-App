'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { isValidUuid } from '@/lib/utils'
import { createAppNotification } from '@/lib/notifications-center'
import {
  ArrowLeft,
  Printer,
  Volume2,
  X,
  CheckCircle2,
  Lock,
  Truck,
  Package,
  AlertTriangle,
  Star,
} from 'lucide-react'

type Lang = 'te' | 'en'

type TimelineEntry = { status: string; timestamp: string; note: string }

type Order = {
  id: string
  orderCode?: string
  buyerId: string
  farmerId: string
  escrowRefId: string
  crop: string
  quantityKg: number
  pricePerKg: number
  totalAmount: number
  farmerName: string
  buyerName: string
  village: string
  createdAt: string
  deliveryOtp: string
  status: 'Placed' | 'Escrow Protected' | 'In Transit' | 'Delivered' | 'Disputed / Frozen' | 'Refunded'
  timeline: TimelineEntry[]
}

type Dispute = { orderId: string; reason: string; createdAt: string }

type Review = { orderId: string; rating: number; comment: string; createdAt: string }

const DISPUTES_KEY = 'ff_disputes'
const REVIEWS_KEY = 'ff_reviews'
const ORDER_OTP_KEY = 'ff_order_otps'

function loadOtpMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(ORDER_OTP_KEY)
    if (raw) return JSON.parse(raw) as Record<string, string>
  } catch {
    // ignore
  }
  return {}
}

function saveOtpMap(map: Record<string, string>) {
  try {
    localStorage.setItem(ORDER_OTP_KEY, JSON.stringify(map))
  } catch {
    // ignore
  }
}

function generateFourDigitOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000))
}

function ensureOrderOtp(order: Order): Order {
  let otp = (order.deliveryOtp || '').trim()
  const map = loadOtpMap()
  if (!otp && map[order.id]) otp = map[order.id]
  if (!otp) {
    otp = generateFourDigitOtp()
    map[order.id] = otp
    saveOtpMap(map)
  } else {
    map[order.id] = otp
    saveOtpMap(map)
  }
  if (isSupabaseConfigured && isValidUuid(order.id)) {
    void supabase
      .from('orders')
      .update({ otp, delivery_otp: otp })
      .eq('id', order.id)
      .then(() => undefined, () => undefined)
  }
  return { ...order, deliveryOtp: otp }
}

function mapRow(
  r: Record<string, unknown>,
  cropMap: Map<string, string>,
  profileMap: Map<string, string>,
  locationMap: Map<string, string> = new Map(),
): Order {
  const id = String(r.id ?? '')
  const orderCode = typeof r.order_code === 'string' ? r.order_code : (typeof r.orderCode === 'string' ? r.orderCode : '')
  const cropId = r.crop_id === null || r.crop_id === undefined ? '' : String(r.crop_id)
  const cropName =
    (typeof r.crop_name === 'string' && r.crop_name) ||
    (typeof r.crop === 'string' && r.crop) ||
    cropMap.get(cropId) ||
    'Fresh Produce'
  const buyerId = r.buyer_id === null || r.buyer_id === undefined ? '' : String(r.buyer_id)
  const farmerId = r.farmer_id === null || r.farmer_id === undefined ? '' : String(r.farmer_id)
  const buyerName =
    (typeof r.buyer_name === 'string' && r.buyer_name) ||
    profileMap.get(buyerId) ||
    'Buyer'
  const farmerName =
    (typeof r.farmer_name === 'string' && r.farmer_name) ||
    profileMap.get(farmerId) ||
    'Farmer'
  const quantityKg = Number(r.quantity_kg ?? r.quantity ?? 0)
  const pricePerKg = Number(r.price_per_kg ?? 0)
  const totalAmount = Number(r.total_amount ?? r.total_price ?? 0)
  const deliveryOtp = String(r.otp ?? r.delivery_otp ?? r.deliveryOtp ?? '')
  const statusRaw = typeof r.status === 'string' ? r.status : 'Placed'
  const normalizeStatus = (raw: string): Order['status'] => {
    const key = raw.trim().toLowerCase().replace(/[\s_]+/g, ' ')
    if (key === 'placed' || key === 'pending' || key === 'accepted' || key === 'confirmed' || key === 'new') return 'Placed'
    if (key === 'escrow protected' || key === 'escrow' || key === 'locked' || key === 'secured') return 'Escrow Protected'
    if (key === 'in transit' || key === 'intransit' || key === 'transit' || key === 'dispatched' || key === 'shipped' || key === 'in progress' || key === 'processing') return 'In Transit'
    if (key === 'delivered' || key === 'complete' || key === 'completed') return 'Delivered'
    if (key === 'disputed / frozen' || key === 'disputed' || key === 'frozen' || key === 'dispute') return 'Disputed / Frozen'
    if (key === 'refunded' || key === 'refund') return 'Refunded'
    // Case-insensitive match against the canonical UI statuses.
    const validStatuses: Order['status'][] = ['Placed', 'Escrow Protected', 'In Transit', 'Delivered', 'Disputed / Frozen', 'Refunded']
    const match = validStatuses.find((s) => s.toLowerCase() === key)
    if (match) return match
    return 'Placed'
  }
  const status = normalizeStatus(statusRaw)
  const createdAt = typeof r.created_at === 'string' ? r.created_at : new Date().toISOString()
  const escrowRefId =
    (typeof r.escrow_ref_id === 'string' && r.escrow_ref_id) ||
    (typeof r.escrowRefId === 'string' && r.escrowRefId) ||
    `ESC-${id.slice(-5) || '00000'}`
  const village =
    (typeof r.village === 'string' && r.village) ||
    (typeof r.delivery_address === 'string' && r.delivery_address) ||
    locationMap.get(cropId) ||
    ''
  const timeline: TimelineEntry[] = [{ status: 'Placed', timestamp: createdAt, note: 'Order loaded from database.' }]
  return {
    id,
    orderCode,
    buyerId,
    farmerId,
    escrowRefId,
    crop: cropName,
    quantityKg,
    pricePerKg,
    totalAmount,
    farmerName,
    buyerName,
    village,
    createdAt,
    deliveryOtp,
    status,
    timeline,
  }
}

export default function OrdersPage() {
  const router = useRouter()
  const authUser = useAuthStore((s) => s.user)
  const [lang, setLang] = useState<Lang>('te')
  const [orders, setOrders] = useState<Order[]>([])
  const [user, setUser] = useState<{ name?: string; role?: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'Active' | 'History' | 'Disputed' | 'All'>('Active')

  const [otpModal, setOtpModal] = useState<Order | null>(null)
  const [otpInput, setOtpInput] = useState('')
  const [otpError, setOtpError] = useState('')

  const [disputeModal, setDisputeModal] = useState<Order | null>(null)
  const [disputeReason, setDisputeReason] = useState('')

  const [reviewModal, setReviewModal] = useState<Order | null>(null)
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewComment, setReviewComment] = useState('')

  const [reviews, setReviews] = useState<Review[]>([])

  const [printOrder, setPrintOrder] = useState<Order | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  const [toast, setToast] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ff_user')
      if (raw) setUser(JSON.parse(raw))
    } catch {
      setUser(null)
    }
    try {
      const raw = localStorage.getItem(REVIEWS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setReviews(parsed as Review[])
      }
    } catch {
      setReviews([])
    }
  }, [])

  const userId = authUser?.id || (() => { try { const raw = localStorage.getItem('ff_user'); if (!raw) return null; const p = JSON.parse(raw); return p?.id || p?.phone || p?.email || p?.name || null } catch { return null } })()

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!isSupabaseConfigured) {
      setLoading(false)
      setOrders([])
      return
    }
    let active = true
    const loadLiveOrders = async () => {
      setLoading(true)
      try {
        let uid = authUser?.id
        if (!uid) {
          try {
            const raw = localStorage.getItem('ff_user')
            if (raw) {
              const parsed = JSON.parse(raw)
              uid = parsed?.id || parsed?.phone || parsed?.email || parsed?.name
            }
          } catch {
            uid = undefined
          }
        }
        let query = supabase.from('orders').select('*').order('created_at', { ascending: false })
        if (!uid) {
          if (active) setOrders([])
          return
        }
        const role = String(authUser?.role || user?.role || '').toLowerCase()
        if (role === 'buyer') {
          query = query.eq('buyer_id', uid)
        } else if (role === 'farmer') {
          query = query.eq('farmer_id', uid)
        } else {
          query = query.or(`buyer_id.eq.${uid},farmer_id.eq.${uid}`)
        }
        const { data, error } = await query
        if (error) {
          console.error('orders fetch error:', error)
          if (active) setOrders([])
          return
        }
        const rows = (data ?? []) as Record<string, unknown>[]
        const cropIds = Array.from(
          new Set(rows.map((r) => r.crop_id).filter((v): v is string | number => v !== null && v !== undefined)),
        )
        const uuidCropIds = cropIds.filter((id) => isValidUuid(id))
        const cropMap = new Map<string, string>()
        const locationMap = new Map<string, string>()
        if (uuidCropIds.length > 0) {
          const { data: cropsData } = await supabase.from('crops').select('id, crop_name, location').in('id', uuidCropIds)
          for (const c of cropsData ?? []) {
            const raw = c as Record<string, unknown>
            cropMap.set(String(raw.id), String(raw.crop_name ?? raw.name ?? 'Fresh Produce'))
            const loc = (typeof raw.location === 'string' && raw.location) || ''
            if (loc) locationMap.set(String(raw.id), loc)
          }
          const { data: lotsData } = await supabase.from('harvest_lots').select('id, crop_name, village').in('id', cropIds)
          for (const l of lotsData ?? []) {
            const raw = l as Record<string, unknown>
            if (!cropMap.has(String(raw.id)) && typeof raw.crop_name === 'string') {
              cropMap.set(String(raw.id), String(raw.crop_name))
            }
            const loc = (typeof raw.village === 'string' && raw.village) || (typeof raw.location === 'string' && raw.location) || ''
            if (loc && !locationMap.has(String(raw.id))) locationMap.set(String(raw.id), loc)
          }
        }
        const profileIds = Array.from(
          new Set(
            rows
              .flatMap((r) => [r.buyer_id, r.farmer_id])
              .filter((v): v is string => typeof v === 'string' && v.length > 0),
          ),
        )
        const profileMap = new Map<string, string>()
        if (profileIds.length > 0 && profileIds.every(isValidUuid)) {
          const { data: profs } = await supabase.from('profiles').select('id, full_name').in('id', profileIds)
          for (const p of profs ?? []) {
            const raw = p as Record<string, unknown>
            if (typeof raw.id === 'string') profileMap.set(raw.id, String(raw.full_name ?? ''))
          }
        }
        if (active) setOrders(rows.map((r) => mapRow(r, cropMap, profileMap, locationMap)).map(ensureOrderOtp))
      } catch (err) {
        console.error('orders load error:', err)
        if (active) setOrders([])
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadLiveOrders()
    return () => {
      active = false
    }
  }, [authUser?.id, userId, refreshKey])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => {
    try {
      localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews))
    } catch {
      // ignore
    }
  }, [reviews])

  const persistStatus = async (orderId: string, newStatus: Order['status']) => {
    if (!isSupabaseConfigured) return
    if (!isValidUuid(orderId)) return
    try {
      await supabase.from('orders').update({ status: newStatus }).eq('id', orderId)
    } catch (err) {
      console.error('order status update error:', err)
    }
  }

  const cancelOrder = async (orderId: string) => {
    if (!isSupabaseConfigured) return
    if (!isValidUuid(orderId)) return
    try {
      await supabase.from('orders').update({ status: 'Cancelled' }).eq('id', orderId)
    } catch (err) {
      console.error('order cancel error:', err)
    }
    setToast(t('ఆర్డర్ రద్దు చేయబడింది.', 'Order cancelled.'))
    setRefreshKey((k) => k + 1)
  }

  const updateStatus = (orderId: string, newStatus: Order['status'], note: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o
        const entry: TimelineEntry = { status: newStatus, timestamp: new Date().toISOString(), note }
        return { ...o, status: newStatus, timeline: [...o.timeline, entry] }
      }),
    )
    void persistStatus(orderId, newStatus)
  }

  const lockEscrow = (o: Order) => {
    const secured = ensureOrderOtp(o)
    setOrders((prev) => prev.map((x) => (x.id === o.id ? secured : x)))
    updateStatus(secured.id, 'Escrow Protected', 'Payment locked in escrow.')
    if (o.farmerId) {
      void createAppNotification({
        user_id: o.farmerId,
        role: 'farmer',
        title: 'Order Locked in Escrow',
        message: `${o.crop} x ${o.quantityKg} kg`,
        order_id: o.id,
      }).catch(() => {})
    }
  }

  const markTransit = (o: Order) => {
    updateStatus(o.id, 'In Transit', 'Dispatched by farmer.')
  }

  const verifyOtp = async (value?: string) => {
    if (!otpModal) return
    const entered = (value ?? otpInput).trim()
    if (!/^\d{4}$/.test(entered)) {
      setOtpError(t('OTP తప్పు. సరైన 4-అంకెల OTP నమోదు చేయండి.', 'OTP does not match. Please enter the correct 4-digit OTP.'))
      return
    }
    try {
      const res = await fetch('/api/orders/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: otpModal.id, otp: entered }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) {
        setOtpError(
          data?.error || t('OTP తప్పు. సరైన 4-అంకెల OTP నమోదు చేయండి.', 'OTP does not match. Please enter the correct 4-digit OTP.'),
        )
        return
      }
    } catch (err) {
      setOtpError(t('స్థితి అప్‌డేట్ విఫలమైంది.', err instanceof Error ? err.message : 'Could not update order status.'))
      return
    }
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== otpModal.id) return o
        const entry: TimelineEntry = { status: 'Delivered', timestamp: new Date().toISOString(), note: 'Delivery OTP verified. Payment released.' }
        return { ...o, status: 'Delivered', timeline: [...o.timeline, entry] }
      }),
    )
    if (otpModal.buyerId) {
      void createAppNotification({
        user_id: otpModal.buyerId,
        role: 'buyer',
        title: 'Order Delivered',
        message: `${otpModal.crop} x ${otpModal.quantityKg} kg`,
        order_id: otpModal.id,
      }).catch(() => {})
    }
    void createAppNotification({
      user_id: null,
      role: 'admin',
      title: 'Order Delivered',
      message: `${otpModal.crop} x ${otpModal.quantityKg} kg`,
      order_id: otpModal.id,
    }).catch(() => {})
    setOtpModal(null)
    setOtpInput('')
    setOtpError('')
    setToast(t('డెలివరీ వెరిఫై అయ్యింది. చెల్లింపు విడుదల.', 'Delivery verified. Payment released.'))
  }

  const raiseDispute = () => {
    if (!disputeModal) return
    const reason = disputeReason.trim() || 'Quality issue'
    updateStatus(disputeModal.id, 'Disputed / Frozen', `Dispute raised: ${reason}`)
    try {
      const raw = localStorage.getItem(DISPUTES_KEY)
      const list: Dispute[] = raw ? JSON.parse(raw) : []
      list.push({ orderId: disputeModal.id, reason, createdAt: new Date().toISOString() })
      localStorage.setItem(DISPUTES_KEY, JSON.stringify(list))
    } catch {
      // ignore
    }
    setDisputeModal(null)
    setDisputeReason('')
  }

  const saveReview = () => {
    if (!reviewModal || reviewRating < 1) return
    const review: Review = {
      orderId: reviewModal.id,
      rating: reviewRating,
      comment: reviewComment.trim(),
      createdAt: new Date().toISOString(),
    }
    setReviews((prev) => {
      const filtered = prev.filter((r) => r.orderId !== reviewModal.id)
      return [...filtered, review]
    })
    setReviewModal(null)
    setReviewRating(0)
    setReviewComment('')
  }

  const reviewFor = (orderId: string) => reviews.find((r) => r.orderId === orderId)

  const isActiveStatus = (s: string) => {
    const key = String(s).toLowerCase().trim()
    if (key === 'placed' || key === 'pending' || key === 'accepted' || key === 'confirmed' || key === 'escrow protected' || key === 'escrow' || key === 'in transit' || key === 'in_transit' || key === 'dispatched' || key === 'shipped' || key === 'processing' || key === 'in progress' || key === 'transit' || key === 'locked' || key === 'secured' || key === 'new') return true
    if (key.includes('transit') || key.includes('pending') || key.includes('accepted') || key.includes('placed') || key.includes('escrow') || key.includes('dispatch')) return true
    return false
  }
  const activeOrders = orders.filter((o) => isActiveStatus(o.status))
  const historyOrders = orders.filter((o) => {
    const key = String(o.status).toLowerCase()
    return key.includes('deliver') || key.includes('refund') || key.includes('cancel') || key.includes('complete')
  })
  const disputedOrders = orders.filter((o) => {
    const key = String(o.status).toLowerCase()
    return key.includes('disput') || key.includes('frozen')
  })

  const filtered = tab === 'Active' ? activeOrders
    : tab === 'History' ? historyOrders
    : tab === 'Disputed' ? disputedOrders
    : orders

  const speak = (o: Order) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const text =
        lang === 'te'
          ? `${o.crop} ఆర్డర్. స్థితి ${o.status}. మొత్తం ${o.totalAmount} రూపాయలు. డెలివరీ OTP ${o.deliveryOtp}.`
          : `${o.crop} order. Status ${o.status}. Total ${o.totalAmount} rupees. Delivery OTP ${o.deliveryOtp}.`
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      window.speechSynthesis.speak(u)
    } catch {
      // ignore
    }
  }

  const statusColor = (s: Order['status']) => {
    switch (s) {
      case 'Placed': return 'bg-gray-100 text-gray-700'
      case 'Escrow Protected': return 'bg-purple-100 text-purple-700'
      case 'In Transit': return 'bg-blue-100 text-blue-700'
      case 'Delivered': return 'bg-emerald-100 text-emerald-700'
      case 'Disputed / Frozen': return 'bg-red-100 text-red-700'
      case 'Refunded': return 'bg-amber-100 text-amber-700'
    }
  }

  const steps = ['Placed', 'Escrow Protected', 'In Transit', 'Delivered']

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-gray-900">
      <header className="sticky top-0 z-30 bg-[#1B4D3E] text-white border-b border-[#1B4D3E]">
        <div className="flex items-center justify-between px-4 py-3 max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="text-sm font-extrabold text-gray-900">Orders & Escrow</p>
            <p className="text-[10px] text-gray-500">ఆర్డర్లు & ఎస్క్రో</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-gray-100 text-gray-700">
              {user?.role === 'buyer' ? 'Buyer' : 'Farmer'}
            </span>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
              className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
            >
              {lang === 'te' ? 'EN' : 'TE'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Tabs */}
        <div className="grid grid-cols-4 gap-2">
          {([
            { key: 'Active', label: `Active Orders (${activeOrders.length})` },
            { key: 'History', label: `Order History (${historyOrders.length})` },
            { key: 'Disputed', label: `Disputed (${disputedOrders.length})` },
            { key: 'All', label: `All (${orders.length})` },
          ] as const).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`px-2 py-2 rounded-xl text-[10px] sm:text-xs font-bold border ${
                tab === t.key ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
            {t('లోడ్ అవుతోంది...', 'Loading orders...')}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
            {t('ఆర్డర్లు లేవు.', 'No orders.')}
          </div>
        )}

        {filtered.map((o) => {
          const rv = reviewFor(o.id)
          const isBuyerView = user?.role === 'buyer' || authUser?.id === o.buyerId
          return (
            <div key={o.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-extrabold text-gray-900">#{o.orderCode || `FF-2026-${o.id.slice(-4).toUpperCase()}`}</p>
                  <p className="text-xs text-gray-500">{o.crop} • {o.quantityKg} kg • {o.village}</p>
                  <p className="text-[10px] text-gray-400">{o.farmerName} → {o.buyerName}</p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${statusColor(o.status)}`}>
                  {o.status}
                </span>
              </div>

              {/* Stepper */}
              {(o.status !== 'Disputed / Frozen' && o.status !== 'Refunded') && (
                <div className="flex items-center justify-between">
                  {steps.map((s, i) => {
                    const idx = steps.indexOf(o.status === 'Delivered' ? 'Delivered' : o.status)
                    const done = idx >= i
                    const current = o.status === s
                    return (
                      <div key={s} className="flex-1 flex flex-col items-center">
                        <div className={`h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          done ? 'bg-[#16A34A] text-white' : 'bg-gray-100 text-gray-400'
                        }`}>
                          {done ? '✓' : i + 1}
                        </div>
                        <p className={`text-[9px] mt-1 ${current ? 'font-bold text-gray-900' : 'text-gray-400'}`}>{s}</p>
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-gray-600">
                <span>{t('మొత్తం', 'Total')}: ₹{o.totalAmount}</span>
              </div>

              {o.status === 'In Transit' && isBuyerView && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm font-extrabold text-[#16A34A] flex items-center justify-between gap-2">
                  <span>{t('డెలివరీ OTP', 'Delivery OTP')}: {o.deliveryOtp}</span>
                  <button type="button" onClick={() => { try { navigator.clipboard.writeText(o.deliveryOtp) } catch {} }} className="text-xs font-bold text-[#16A34A] border border-emerald-300 rounded-full px-2 py-1 bg-white">Copy</button>
                </div>
              )}
              {o.status === 'In Transit' && !isBuyerView && (
                <div className="rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 text-sm font-bold text-gray-700">
                  {t('కొనుగోలుదారు ఇచ్చిన 4-అంకెల OTP నమోదు చేయండి', 'Enter the 4-digit OTP shared by the buyer')}
                </div>
              )}

              {o.status === 'Delivered' && rv && (
                <div className="text-xs font-bold text-amber-700">
                  {'★'.repeat(rv.rating)}{'☆'.repeat(5 - rv.rating)} {rv.rating}/5 • Reviewed
                </div>
              )}

              {/* Actions */}
              {o.status === 'Placed' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => lockEscrow(o)}
                    className="flex-1 h-10 rounded-full bg-[#7C3AED] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Lock className="h-3 w-3" /> {t('Escrow లో లాక్ చేయండి', 'Lock Payment in Escrow')}
                  </button>
                  <button
                    type="button"
                    onClick={() => cancelOrder(o.id)}
                    className="flex-1 h-10 rounded-full border-2 border-red-500 text-red-600 text-xs font-bold"
                  >
                    {t('రద్దు చేయండి', 'Cancel Order')}
                  </button>
                </div>
              )}
              {o.status === 'Escrow Protected' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => markTransit(o)}
                    className="flex-1 h-10 rounded-full bg-[#2563EB] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Truck className="h-3 w-3" /> {t('డిస్పాచ్ / ట్రాన్సిట్', 'Mark Dispatched / In Transit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDisputeModal(o); setDisputeReason('') }}
                    className="flex-1 h-10 rounded-full border-2 border-red-500 text-red-600 text-xs font-bold"
                  >
                    {t('ఫ్రీజ్ & డిస్ప్యూట్', 'Freeze & Raise Dispute')}
                  </button>
                </div>
              )}
              {o.status === 'In Transit' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setOtpModal(o); setOtpInput(''); setOtpError('') }}
                    className="flex-1 h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <CheckCircle2 className="h-3 w-3" /> {t('OTP వెరిఫై & చెల్లింపు', 'Verify OTP & Release Payment')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDisputeModal(o); setDisputeReason('') }}
                    className="flex-1 h-10 rounded-full border-2 border-red-500 text-red-600 text-xs font-bold"
                  >
                    {t('ఫ్రీజ్ & డిస్ప్యూట్', 'Freeze & Raise Dispute')}
                  </button>
                </div>
              )}

              {o.status === 'Delivered' && tab === 'History' && !rv && (
                <button
                  type="button"
                  onClick={() => { setReviewModal(o); setReviewRating(0); setReviewComment('') }}
                  className="w-full h-10 rounded-full border-2 border-amber-500 text-amber-700 text-xs font-bold inline-flex items-center justify-center gap-1"
                >
                  <Star className="h-3 w-3" /> ⭐ Rate Farmer / రివ్యూ ఇవ్వండి
                </button>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setExpanded(expanded === o.id ? null : o.id)}
                  className="text-xs font-bold text-[#2563EB]"
                >
                  {expanded === o.id ? t('దాచు', 'Hide') : t('పూర్తి వివరాలు', 'Full Breakdown')}
                </button>
                <button
                  type="button"
                  onClick={() => setPrintOrder(o)}
                  className="text-xs font-bold text-gray-600 inline-flex items-center gap-1"
                >
                  <Printer className="h-3 w-3" /> {t('ప్రింట్', 'Print')}
                </button>
                <button
                  type="button"
                  onClick={() => speak(o)}
                  className="text-xs font-bold text-[#16A34A] inline-flex items-center gap-1"
                >
                  <Volume2 className="h-3 w-3" /> 🔊
                </button>
              </div>

              {expanded === o.id && (
                <div className="rounded-xl bg-gray-50 p-3 space-y-2 text-xs">
                  <p>{o.quantityKg} kg × ₹{o.pricePerKg}/kg = ₹{o.totalAmount}</p>
                  <p>{t('ప్లాట్‌ఫార్మ్ ఫీ', 'Platform Fee')}: ₹0 (Zero Middleman)</p>
                  <p>{t('రైతుకు నెట్', 'Net to Farmer')}: ₹{o.totalAmount}</p>
                  <div className="mt-2 space-y-1">
                    {o.timeline.map((tl, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <span className="font-bold text-gray-700">{tl.status}</span>
                        <span className="text-gray-400">{new Date(tl.timestamp).toLocaleString()}</span>
                        <span className="text-gray-500">— {tl.note}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </main>

      {/* OTP modal */}
      {otpModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('డెలివరీ OTP వెరిఫై', 'Verify Delivery OTP')}</p>
              <button type="button" onClick={() => setOtpModal(null)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-xl bg-gray-50 p-3 space-y-1">
              <p className="text-xs font-bold text-gray-900">Order ID: #{otpModal.orderCode || `FF-2026-${otpModal.id.slice(-4).toUpperCase()}`}</p>
              <p className="text-xs text-gray-600">Crop: {otpModal.crop}</p>
            </div>
            <p className="text-xs text-gray-500">{t('4-అంకెల OTP వేయండి', 'Enter 4-digit OTP')}</p>
            <input
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="0000"
              maxLength={4}
              className="w-full h-11 rounded-xl border border-gray-200 px-3 text-center text-gray-900 tracking-widest font-bold"
            />
            {otpError && <p className="text-sm text-red-600">{otpError}</p>}
            <button type="button" onClick={() => verifyOtp()} className="w-full h-11 rounded-full bg-[#16A34A] text-white font-bold">
              {t('వెరిఫై', 'Verify')}
            </button>
          </div>
        </div>
      )}

      {/* Dispute modal */}
      {disputeModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('డిస్ప్యూట్ రైజ్', 'Raise Dispute')}</p>
              <button type="button" onClick={() => setDisputeModal(null)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder={t('కారణం (ఉదా: బరువు తేడా)', 'Reason (e.g., Weight mismatch)')}
              className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
            />
            <button type="button" onClick={raiseDispute} className="w-full h-11 rounded-full bg-red-600 text-white font-bold">
              {t('ఫ్రీజ్ & సబ్మిట్', 'Freeze & Submit')}
            </button>
          </div>
        </div>
      )}

      {/* Review modal */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('రివ్యూ ఇవ్వండి', 'Rate Farmer')}</p>
              <button type="button" onClick={() => setReviewModal(null)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-gray-500">{reviewModal.crop} • {reviewModal.farmerName}</p>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className="text-3xl"
                  aria-label={`${n} star`}
                >
                  {n <= reviewRating ? '★' : '☆'}
                </button>
              ))}
            </div>
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={t('కామెంట్ (ఉదా: మంచి నాణ్యత టమోటాలు)', 'Comment (e.g., Good quality tomatoes, exact weight)')}
              className="w-full h-20 rounded-xl border border-gray-200 px-3 py-2 text-gray-900 text-sm"
            />
            <button
              type="button"
              onClick={saveReview}
              disabled={reviewRating < 1}
              className="w-full h-11 rounded-full bg-[#16A34A] text-white font-bold disabled:opacity-50"
            >
              {t('సేవ్', 'Save Review')}
            </button>
          </div>
        </div>
      )}

      {/* Print modal */}
      {printOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('ఇన్వాయిస్', 'Invoice')}</p>
              <button type="button" onClick={() => setPrintOrder(null)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="text-xs space-y-1">
              <p>Order ID: #{printOrder.orderCode || `FF-2026-${printOrder.id.slice(-4).toUpperCase()}`}</p>
              <p>Crop: {printOrder.crop}</p>
              <p>Quantity: {printOrder.quantityKg} kg</p>
              <p>Price/kg: ₹{printOrder.pricePerKg}</p>
              <p>Total: ₹{printOrder.totalAmount}</p>
              <p>Status: {printOrder.status}</p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold"
            >
              {t('ప్రింట్', 'Print')}
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-emerald-600 text-white text-sm font-bold px-5 py-3 shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}