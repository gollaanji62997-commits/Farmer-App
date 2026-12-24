'use client'

import { useState, useEffect } from 'react'
import {
  Sprout,
  Users,
  Store,
  IndianRupee,
  Clock,
  Package,
  ShoppingBag,
  Check,
  X,
  Bell,
  Activity,
  ShieldCheck,
  LayoutDashboard,
  MapPin,
  CreditCard,
  Settings,
  CheckCircle2,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import RoleAvatar from '@/components/common/RoleAvatar'
import BottomNav from '@/components/home/BottomNav'
import ProfileDialog from '@/components/home/ProfileDialog'
import { Card, SectionHeading } from '@/components/home/ui'
import { isBuyerVerified, setBuyerVerified } from '@/lib/buyer-trust'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { fetchAllOrders, type RemoteOrder } from '@/lib/orders'

const VOLUME = [
  { day: 'Mon', value: 3.2 },
  { day: 'Tue', value: 4.1 },
  { day: 'Wed', value: 3.6 },
  { day: 'Thu', value: 5.2 },
  { day: 'Fri', value: 4.8 },
]
const MAX_VOLUME = Math.max(...VOLUME.map((d) => d.value))

type QueueRow = {
  id: string
  name: string
  type: 'Farmer' | 'Buyer'
  place: string
  docs: string
}

const INITIAL_QUEUE: QueueRow[] = [
  { id: 'q1', name: 'Narayana Reddy', type: 'Farmer', place: 'Kurnool', docs: 'Aadhaar, land record' },
  { id: 'q2', name: 'Suresh Traders', type: 'Buyer', place: 'Nellore', docs: 'GST, trade licence' },
  { id: 'q3', name: 'Lakshmi Devi', type: 'Farmer', place: 'Madanapalle', docs: 'Aadhaar, bank passbook' },
]

const KPIS = [
  { key: 'farmers', label: 'Total Farmers', icon: Users, tone: 'bg-emerald-50 text-[#7C3AED]', trend: 'Registered farmers' },
  { key: 'buyers', label: 'Total Buyers', icon: Store, tone: 'bg-amber-50 text-amber-700', trend: 'Registered buyers' },
  { key: 'lots', label: 'Active Harvest Lots', icon: Package, tone: 'bg-sky-50 text-sky-700', trend: 'Live lots' },
  { key: 'orders', label: 'Live Orders', icon: ShoppingBag, tone: 'bg-violet-50 text-violet-700', trend: 'Open orders' },
  { key: 'escrow', label: 'Total Escrow Revenue', icon: IndianRupee, tone: 'bg-emerald-50 text-[#7C3AED]', trend: 'Escrow value' },
]

const NOTIFICATIONS = [
  { title: '14 accounts wait for review', detail: 'Oldest request is 2 days old.' },
  { title: 'Agmarknet sync completed', detail: 'Tomato, onion and chilli prices updated at 9:00 AM.' },
  { title: 'Daily volume reached ₹4.8L', detail: 'Highest volume this week.' },
]

export default function AdminView() {
  const [queue, setQueue] = useState<QueueRow[]>(INITIAL_QUEUE)
  const [recentOrders, setRecentOrders] = useState<RemoteOrder[]>([])
  const [approved, setApproved] = useState<string[]>([])
  const [kpiValues, setKpiValues] = useState<Record<string, string>>({
    farmers: '—',
    buyers: '—',
    lots: '—',
    orders: '—',
    escrow: '—',
  })

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    const load = async () => {
      try {
        const [farmersRes, buyersRes, lotsRes, ordersRes] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'farmer'),
          supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'buyer'),
          supabase.from('crops').select('id', { count: 'exact', head: true }),
          supabase.from('orders').select('id,total_amount,status', { count: 'exact' }),
        ])
        if (!active) return
        const escrow = (Array.isArray(ordersRes.data) ? ordersRes.data : []).reduce(
          (sum: number, o: any) => sum + Number(o?.total_amount || 0),
          0,
        )
        setKpiValues({
          farmers: String(farmersRes.count ?? 0),
          buyers: String(buyersRes.count ?? 0),
          lots: String(lotsRes.count ?? 0),
          orders: String(ordersRes.count ?? 0),
          escrow: `₹${escrow.toLocaleString('en-IN')}`,
        })
        try {
          const list = await fetchAllOrders()
          if (active) setRecentOrders(list.slice(0, 5))
        } catch (err) {
          console.error('admin orders load error:', err)
        }
        if (active) loadTrustData()
      } catch (err) {
        console.error('admin kpi load error:', err)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])
  const [rejected, setRejected] = useState<string[]>([])
  const [profileOpen, setProfileOpen] = useState(false)
  const [buyerQueue, setBuyerQueue] = useState([
    { id: 'b1', name: 'Suresh Traders', place: 'Nellore' },
    { id: 'b2', name: 'Madanapalle Buyer', place: 'Madanapalle' },
    { id: 'b3', name: 'Sri Balaji Vegetables', place: 'Madanapalle' },
  ])
  const [, setVerifiedTick] = useState(0)
  const [notifyOpen, setNotifyOpen] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const [farmers, setFarmers] = useState<any[]>([])
  const [disputes, setDisputes] = useState<any[]>([])
  const [disputeFilter, setDisputeFilter] = useState<'all' | 'open' | 'resolved'>('all')
  const [inputItems, setInputItems] = useState<any[]>([])

  const filteredDisputes = disputes.filter((d) => {
    if (disputeFilter === 'all') return true
    if (disputeFilter === 'open') return d.status === 'open' || d.status === 'in_review'
    return d.status === 'resolved'
  })

  const loadTrustData = async () => {
    if (!isSupabaseConfigured) return
    try {
      const { data: fData } = await supabase
        .from('profiles')
        .select('id, full_name, phone, is_verified, created_at')
        .eq('role', 'farmer')
        .order('created_at', { ascending: false })
      setFarmers(fData || [])
    } catch (err) {
      console.error('farmers load error:', err)
    }
    try {
      const { data: dData } = await supabase
        .from('disputes')
        .select('*')
        .order('created_at', { ascending: false })
      setDisputes(dData || [])
    } catch (err) {
      console.error('disputes load error:', err)
    }
    try {
      const { data: iData } = await supabase
        .from('inputs_catalog')
        .select('*')
        .order('created_at', { ascending: false })
      setInputItems(iData || [])
    } catch (err) {
      console.error('inputs load error:', err)
    }
  }

  const setFarmerVerified = async (id: string, value: boolean) => {
    try {
      await supabase.from('profiles').update({ is_verified: value }).eq('id', id)
      setFarmers((prev) => prev.map((f) => (f.id === id ? { ...f, is_verified: value } : f)))
      setNote(value ? 'Farmer verified.' : 'Farmer verification revoked.')
    } catch (err) {
      console.error('farmer verify error:', err)
    }
  }

  const updateDisputeStatus = async (id: string, status: string) => {
    try {
      await supabase.from('disputes').update({ status }).eq('id', id)
      setDisputes((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)))
      setNote(`Dispute marked ${status}.`)
    } catch (err) {
      console.error('dispute update error:', err)
    }
  }

  const setInputStatus = async (id: string, status: string) => {
    try {
      await supabase.from('inputs_catalog').update({ approval_status: status }).eq('id', id)
      setInputItems((prev) => prev.map((i) => (i.id === id ? { ...i, approval_status: status } : i)))
      setNote(`Input item ${status}.`)
    } catch (err) {
      console.error('input status error:', err)
    }
  }

  const decide = (row: QueueRow, ok: boolean) => {
    setQueue((prev) => prev.filter((item) => item.id !== row.id))
    if (ok) setApproved((prev) => [...prev, row.name])
    else setRejected((prev) => [...prev, row.name])
    setNote(`${row.name} ${ok ? 'approved' : 'rejected'}.`)
  }

  return (
    <div className="min-h-screen bg-[#F5F3FF] pb-28 text-gray-900">
      <header className="mx-auto w-full max-w-3xl px-4 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7C3AED] text-white shadow-sm">
              <Sprout className="h-5 w-5" />
            </span>
            <p className="truncate text-base font-extrabold tracking-tight text-gray-900">
              FreshFarm <span className="text-[#7C3AED]">AI</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setNotifyOpen(true)}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition-colors hover:text-[#7C3AED]"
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
              <RoleAvatar role="admin" size={38} />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold tracking-tight text-gray-900">Admin Panel</h1>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-gray-500">
              <ShieldCheck className="h-3 w-3 shrink-0 text-[#7C3AED]" />
              Prasad Rao · Super Admin
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-[#7C3AED]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            System Live
          </span>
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

        {/* KPI cards */}
        <section>
          <SectionHeading title="Overview" />
          <div className="grid grid-cols-2 gap-3">
            {KPIS.map((kpi) => (
              <Card key={kpi.label} className="p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.tone}`}>
                    <kpi.icon className="h-[18px] w-[18px]" />
                  </span>
                </div>
                <p className="mt-2.5 text-xl font-extrabold tracking-tight text-gray-900">{kpiValues[kpi.key]}</p>
                <p className="text-[11px] font-semibold text-gray-500">{kpi.label}</p>
                <p className="mt-1 text-[9px] font-medium text-emerald-600">{kpi.trend}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Volume + API health */}
        <Card className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-gray-900">Daily Volume</h2>
              <p className="text-[11px] text-gray-500">Trading value this week (₹ lakh)</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#7C3AED]">
              <Activity className="h-3 w-3" />
              1.2k live
            </span>
          </div>

          <div className="mt-4 flex h-32 items-end justify-between gap-2">
            {VOLUME.map((day) => {
              const height = Math.max(12, (day.value / MAX_VOLUME) * 100)
              const isToday = day.day === 'Fri'
              return (
                <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                  <span className={`text-[9px] font-bold ${isToday ? 'text-[#7C3AED]' : 'text-gray-400'}`}>
                    {day.value}
                  </span>
                  <div className="flex h-20 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[34px] rounded-t-lg ${
                        isToday ? 'bg-[#7C3AED]' : 'bg-emerald-200'
                      }`}
                      style={{ height: `${height}%` }}
                      aria-label={`${day.day}: ${day.value} lakh rupees`}
                    />
                  </div>
                  <span className={`text-[10px] font-semibold ${isToday ? 'text-[#7C3AED]' : 'text-gray-500'}`}>
                    {day.day}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Agmarknet: Active
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Gemini AI: Active
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              SMS gateway: Delayed
            </span>
          </div>
        </Card>

        {/* Verification queue */}
        <section>
          <SectionHeading
            title="Verification Queue"
            action={
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                {queue.length} pending
              </span>
            }
          />

          <div className="space-y-2.5">
            {queue.length === 0 ? (
              <Card className="flex flex-col items-center gap-1.5 p-6 text-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                <p className="text-sm font-bold text-gray-900">Queue is clear</p>
                <p className="text-[11px] text-gray-500">
                  {approved.length} approved · {rejected.length} rejected in this session
                </p>
              </Card>
            ) : (
              queue.map((row) => (
                <Card key={row.id} className="flex items-center gap-3 p-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      row.type === 'Farmer' ? 'bg-emerald-50 text-[#7C3AED]' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {row.name
                      .split(' ')
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-gray-900">{row.name}</p>
                    <p className="truncate text-[10px] text-gray-500">
                      {row.type} · {row.place} · {row.docs}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => decide(row, true)}
                      aria-label={`Approve ${row.name}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#7C3AED] px-2.5 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-[#166534]"
                    >
                      <Check className="h-3 w-3" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => decide(row, false)}
                      aria-label={`Reject ${row.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-gray-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <X className="h-3 w-3" />
                      Reject
                    </button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </section>

        {/* Buyer verification */}
        <section>
          <SectionHeading title="Buyer Verification" />
          <div className="space-y-2.5">
            {buyerQueue.map((buyer) => {
              const verified = isBuyerVerified(buyer.id) || isBuyerVerified(buyer.name)
              return (
                <Card key={buyer.id} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-gray-900">{buyer.name}</p>
                    <p className="truncate text-[10px] text-gray-500">Buyer · {buyer.place}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBuyerVerified(buyer.id, !verified)
                      setBuyerVerified(buyer.name, !verified)
                      setVerifiedTick((n) => n + 1)
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-colors ${
                      verified
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-gray-100 text-gray-600 border border-gray-200'
                    }`}
                  >
                    {verified ? 'Verified ✓' : 'Approve'}
                  </button>
                </Card>
              )
            })}
          </div>
        </section>

        {/* Farmer verification */}
        <section>
          <SectionHeading title="Farmer Verification (వెరిఫై చేయి)" />
          <div className="space-y-2.5">
            {farmers.length === 0 ? (
              <Card className="p-4 text-center text-sm text-gray-500">No farmers found.</Card>
            ) : (
              farmers.map((f) => (
                <Card key={f.id} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-gray-900">{f.full_name || 'Farmer'}</p>
                    <p className="truncate text-[10px] text-gray-500">
                      {f.phone || '—'} · {f.is_verified ? 'Verified Farmer ✓' : 'Pending'}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFarmerVerified(f.id, true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#7C3AED] px-2.5 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-[#166534]"
                    >
                      Approve (వెరిఫై చేయి)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFarmerVerified(f.id, false)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-gray-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      Revoke / Reject
                    </button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </section>

        {/* Disputes */}
        <section>
          <SectionHeading title="Disputes / Complaints (Mosam Nivarana)" />
          <div className="mb-2 flex gap-2">
            {(['all', 'open', 'resolved'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setDisputeFilter(f)}
                className={`rounded-full px-3 py-1 text-[10px] font-bold border ${
                  disputeFilter === f
                    ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                    : 'bg-white text-gray-600 border-gray-200'
                }`}
              >
                {f === 'all' ? 'All' : f === 'open' ? 'Open' : 'Resolved'}
              </button>
            ))}
          </div>
          <div className="space-y-2.5">
            {filteredDisputes.length === 0 ? (
              <Card className="p-4 text-center text-sm text-gray-500">No disputes.</Card>
            ) : (
              filteredDisputes.map((d) => (
                <Card key={d.id} className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-gray-900">
                        {d.issue_type || 'Other'} · Order #{d.order_id || '—'}
                      </p>
                      <p className="truncate text-[10px] text-gray-500">
                        {d.raised_by_name || 'User'} ({d.role || '—'}) · {d.status}
                      </p>
                    </div>
                  </div>
                  {d.description && (
                    <p className="text-xs text-gray-600">{d.description}</p>
                  )}
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateDisputeStatus(d.id, 'in_review')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-700 transition-colors hover:bg-amber-100"
                    >
                      In Review
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDisputeStatus(d.id, 'resolved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#7C3AED] px-2.5 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-[#166534]"
                    >
                      Resolved
                    </button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </section>

        {/* Input store approval */}
        <section>
          <SectionHeading title="Input Store Approval" />
          <div className="space-y-2.5">
            {inputItems.length === 0 ? (
              <Card className="p-4 text-center text-sm text-gray-500">No input items.</Card>
            ) : (
              inputItems.map((item) => (
                <Card key={item.id} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-gray-900">{item.name}</p>
                    <p className="truncate text-[10px] text-gray-500">
                      {item.category} · {item.approval_status || 'pending'}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setInputStatus(item.id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#7C3AED] px-2.5 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-[#166534]"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputStatus(item.id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-gray-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      Reject
                    </button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </section>

        <section>
          <SectionHeading title="Recent Orders" />
          <div className="space-y-2.5">
            {recentOrders.length === 0 ? (
              <Card className="p-4 text-center text-sm text-gray-500">No orders yet.</Card>
            ) : (
              recentOrders.map((order) => (
                <Card key={order.id} className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-gray-900">{order.cropName || 'Crop'} · #{order.id}</p>
                      <p className="truncate text-[10px] text-gray-500">{order.buyerName || 'Buyer'} → {order.farmerName || 'Farmer'}</p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-[#7C3AED]">₹{Number(order.totalAmount || 0).toLocaleString('en-IN')}</span>
                  </div>
                </Card>
              ))
            )}
          </div>
        </section>

        <p className="px-1 text-center text-[10px] text-gray-400">
          FreshFarm AI · Admin
        </p>
      </main>

      <BottomNav
        tabs={[
          {
            key: 'dashboard',
            label: 'Dashboard',
            icon: LayoutDashboard,
            active: true,
            onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
          },
          { key: 'users', label: 'Users', icon: Users, onClick: () => setNote('User management is not available yet.') },
          { key: 'markets', label: 'Markets', icon: MapPin, onClick: () => setNote('Mandi market settings are not available yet.') },
          { key: 'payments', label: 'Payments', icon: CreditCard, onClick: () => setNote('Payout reports are not available yet.') },
          { key: 'settings', label: 'Settings', icon: Settings, onClick: () => setProfileOpen(true) },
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
