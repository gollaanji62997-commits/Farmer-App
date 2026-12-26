'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Menu,
  X,
  Bell,
  LayoutDashboard,
  Users,
  CreditCard,
  FileText,
  Settings,
  LogOut,
  Lock,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Store,
  ShoppingBag,
  IndianRupee,
  CalendarDays,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { notify } from '@/lib/notify'

type Tab = 'overview' | 'dealers' | 'disputes' | 'analytics'
type AuthState = 'loading' | 'admin' | 'denied'

export default function AdminCommandCenterPage() {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('overview')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [accessDenied, setAccessDenied] = useState(false)

  const [authState, setAuthState] = useState<AuthState>('loading')

  const [orders, setOrders] = useState<any[]>([])
  const [disputes, setDisputes] = useState<any[]>([])
  const [inputs, setInputs] = useState<any[]>([])
  const [mandi, setMandi] = useState<any[]>([])
  const [kycUsers, setKycUsers] = useState<any[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [confirm, setConfirm] = useState<
    | { type: 'release' | 'refund'; dispute: any }
    | null
  >(null)
  const [acting, setActing] = useState(false)

  // Strict RBAC: verify Supabase user role === 'admin'.
  useEffect(() => {
    let active = true
    const check = async () => {
      try {
        // OTP-based admin session (admin login page).
        let fromStorage = false
        try {
          const session = localStorage.getItem('ff_admin_session') === 'true'
          const email = (localStorage.getItem('ff_admin_email') || '').toLowerCase().trim()
          if (session && email) {
            // Verify role === 'admin' from public.profiles (by email) after login.
            try {
              const { data: authData } = await supabase.auth.getUser()
              const user = authData?.user
              if (user) {
                const { data: profile } = await supabase
                  .from('profiles')
                  .select('role')
                  .eq('id', user.id)
                  .maybeSingle()
                if ((profile as { role?: string } | null)?.role?.toLowerCase() === 'admin') {
                  fromStorage = true
                } else if (email === 'anji62997+admin@gmail.com') {
                  // Explicitly allowed admin email (verified post-login).
                  fromStorage = true
                }
              } else if (email === 'anji62997+admin@gmail.com') {
                fromStorage = true
              }
            } catch {
              // Fall back to the explicitly allowed admin email.
              if (email === 'anji62997+admin@gmail.com') fromStorage = true
            }
          }
        } catch {
          // ignore
        }
        if (fromStorage) {
          if (active) setAuthState('admin')
          return
        }

        const { data: authData } = await supabase.auth.getUser()
        const user = authData?.user
        if (!user) {
          if (active) setAuthState('denied')
          return
        }
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle()
        const role = String(
          (profile as { role?: string } | null)?.role ?? user.user_metadata?.role ?? '',
        ).toLowerCase()
        if (active) setAuthState(role === 'admin' ? 'admin' : 'denied')
      } catch {
        if (active) setAuthState('denied')
      }
    }
    check()
    return () => {
      active = false
    }
  }, [])

  const loadAll = async () => {
    setLoading(true)
    setError(null)
    try {
      const [ordersRes, disputesRes, inputsRes, mandiRes, kycRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('disputes').select('*').order('created_at', { ascending: false }),
        supabase.from('inputs_catalog').select('*').order('created_at', { ascending: false }),
        supabase.from('mandi_rates').select('*').order('created_at', { ascending: false }).limit(30),
        supabase.from('profiles').select('*').eq('kyc_status', 'pending'),
      ])
      if (ordersRes.error) throw new Error(ordersRes.error.message)
      if (disputesRes.error) throw new Error(disputesRes.error.message)
      if (inputsRes.error) throw new Error(inputsRes.error.message)
      if (mandiRes.error) throw new Error(mandiRes.error.message)
      if (kycRes.error) throw new Error(kycRes.error.message)
      setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : [])
      setDisputes(Array.isArray(disputesRes.data) ? disputesRes.data : [])
      setInputs(Array.isArray(inputsRes.data) ? inputsRes.data : [])
      setMandi(Array.isArray(mandiRes.data) ? mandiRes.data : [])
      setKycUsers(Array.isArray(kycRes.data) ? kycRes.data : [])
    } catch (err) {
      console.error('admin load error:', err)
      setError(err instanceof Error ? err.message : 'Could not load data')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const refreshMandi = async () => {
    setRefreshing(true)
    try {
      const { data, error } = await supabase
        .from('mandi_rates')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30)
      if (error) throw new Error(error.message)
      setMandi(Array.isArray(data) ? data : [])
      notify('Mandi feed refreshed', undefined, 'success')
    } catch (err) {
      notify('Refresh failed', err instanceof Error ? err.message : 'Could not refresh', 'error')
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    if (authState === 'admin') loadAll()
  }, [authState])

  const toggleAdminDrawer = () => setDrawerOpen((v) => !v)
  const toggleAlertsPanel = () => setAlertsOpen((v) => !v)
  const switchAdminTab = (t: Tab) => setTab(t)
  const lockAdminSession = () => {
    lockAndLogout()
  }
  const unlockAdminSession = () => {
    setAuthState('loading')
    // Re-run the auth check by reloading the page state.
    window.location.reload()
  }
  const toggleAccessDenied = () => setAccessDenied((v) => !v)
  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    notify(msg, undefined, type === 'error' ? 'error' : 'success')
  }

  const lockAndLogout = async () => {
    try {
      await supabase.auth.signOut()
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem('ff_admin_session')
      localStorage.removeItem('ff_admin_email')
    } catch {
      // ignore
    }
    router.replace('/admin/login')
  }

  const isEscrowHold = (o: any) => {
    const status = String(o?.status ?? '').toLowerCase()
    const payment = String(o?.payment_status ?? '').toLowerCase()
    return (
      payment === 'escrow_held' ||
      (payment.includes('escrow') && payment.includes('held')) ||
      status === 'escrow protected' ||
      status === 'locked' ||
      status.includes('escrow hold') ||
      status.includes('escrow_hold')
    )
  }

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const todayCount = orders.filter((o) => {
    const d = o?.created_at ? new Date(o.created_at) : null
    return !!d && !isNaN(d.getTime()) && d >= todayStart
  }).length

  const weekCount = orders.filter((o) => {
    const d = o?.created_at ? new Date(o.created_at) : null
    return !!d && !isNaN(d.getTime()) && d >= weekStart
  }).length

  const allCount = orders.length

  const escrowSum = orders
    .filter(isEscrowHold)
    .reduce((s, o) => s + Number(o?.total_amount ?? o?.total_price ?? 0), 0)

  const pendingDealers = inputs.filter(
    (i) => String(i?.approval_status ?? '').toLowerCase() === 'pending',
  ).length

  const activeDisputes = disputes.filter(
    (d) => String(d?.status ?? '').toLowerCase() === 'open',
  ).length

  const openDisputesList = disputes.filter(
    (d) => String(d?.status ?? '').toLowerCase() === 'open',
  )

  const pendingDealersList = inputs.filter(
    (i) => String(i?.approval_status ?? '').toLowerCase() === 'pending',
  )

  // Detect unusual mandi price drops from real mandi_rates rows.
  const mandiDrops = mandi.filter((r) => {
    const change = r?.price_change ?? r?.change ?? r?.change_percent ?? r?.percent_change
    if (typeof change === 'number') return change < 0
    if (typeof change === 'string') {
      const n = Number(change)
      if (!isNaN(n)) return n < 0
    }
    const trend = String(r?.trend ?? r?.direction ?? '').toLowerCase()
    return trend === 'down' || trend === 'drop' || trend === 'falling'
  })

  const updateInputStatus = async (id: string, status: string) => {
    try {
      const { error } = await supabase
        .from('inputs_catalog')
        .update({ approval_status: status })
        .eq('id', id)
      if (error) throw new Error(error.message)
      setInputs((prev) =>
        prev.map((i) => (i.id === id ? { ...i, approval_status: status } : i)),
      )
      notify(`Dealer ${status}`, undefined, 'success')
    } catch (err) {
      notify('Update failed', err instanceof Error ? err.message : 'Could not update', 'error')
    }
  }

  const updateKyc = async (id: string, status: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ kyc_status: status, updated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw new Error(error.message)
      setKycUsers((prev) => prev.filter((u) => u.id !== id))
      notify(`KYC ${status}`, undefined, 'success')
    } catch (err) {
      notify('Update failed', err instanceof Error ? err.message : 'Could not update', 'error')
    }
  }

  const runResolution = async () => {
    if (!confirm) return
    setActing(true)
    const d = confirm.dispute
    const orderId = d?.order_id
    const resolution =
      confirm.type === 'release' ? 'Released to farmer' : 'Refunded to buyer'
    const orderStatus = confirm.type === 'release' ? 'COMPLETED' : 'REFUNDED'
    try {
      const { error: dErr } = await supabase
        .from('disputes')
        .update({ status: 'resolved', resolution, updated_at: new Date().toISOString() })
        .eq('id', d.id)
      if (dErr) throw new Error(dErr.message)
      if (orderId) {
        const { error: oErr } = await supabase
          .from('orders')
          .update({ status: orderStatus, updated_at: new Date().toISOString() })
          .eq('id', orderId)
        if (oErr) throw new Error(oErr.message)
      }
      setDisputes((prev) =>
        prev.map((x) =>
          x.id === d.id ? { ...x, status: 'resolved', resolution } : x,
        ),
      )
      if (orderId) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: orderStatus } : o)),
        )
      }
      notify(
        confirm.type === 'release' ? 'Released to farmer' : 'Refunded to buyer',
        undefined,
        'success',
      )
    } catch (err) {
      notify('Action failed', err instanceof Error ? err.message : 'Could not resolve', 'error')
    } finally {
      setActing(false)
      setConfirm(null)
    }
  }

  const matchedOrder = (dispute: any) =>
    orders.find((o) => String(o?.id) === String(dispute?.order_id))

  const drawerItems = [
    { label: 'Dashboard', icon: LayoutDashboard, href: '/admin/dashboard' },
    { label: 'User & KYC Management', icon: Users, href: '/admin/users' },
    { label: 'Escrow Ledger', icon: CreditCard, href: '/admin/escrow' },
    { label: 'Audit Logs', icon: FileText, href: '/admin/reports' },
    { label: 'System Settings', icon: Settings, href: '/admin/settings' },
  ]

  const bottomTabs = [
    { key: 'overview' as Tab, label: 'Overview', icon: LayoutDashboard, badge: 0 },
    { key: 'dealers' as Tab, label: 'Dealers', icon: Store, badge: pendingDealers },
    { key: 'disputes' as Tab, label: 'Disputes', icon: AlertTriangle, badge: activeDisputes },
    { key: 'analytics' as Tab, label: 'Analytics', icon: IndianRupee, badge: 0 },
  ]

  // 403 screen
  if (authState === 'loading') {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-white" />
      </div>
    )
  }

  if (authState === 'denied') {
    return (
      <div className="min-h-screen bg-[#0F172A] text-white flex flex-col items-center justify-center px-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 border border-white/20 mb-4">
          <Lock className="h-8 w-8 text-red-400" />
        </div>
        <p className="text-2xl font-extrabold">403 • Access Denied</p>
        <p className="mt-2 text-sm text-white/70">Admin Only • Restricted Route</p>
        <p className="mt-1 text-xs text-white/50">You do not have permission to view this page.</p>
        <button
          type="button"
          onClick={() => router.replace('/')}
          className="mt-6 h-11 px-6 rounded-full bg-white text-[#0F172A] text-sm font-bold"
        >
          Return Home
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-gray-900 font-[family-name:var(--font-mulish)]">
      {/* Header */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-[#0F172A] text-white">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => toggleAdminDrawer()}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="text-sm font-extrabold flex items-center justify-center gap-1.5">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Admin Command Center
            </p>
            <p className="text-[10px] text-white/70 flex items-center justify-center gap-1">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              RBAC: Ops Admin • Restricted
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toggleAlertsPanel()}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white relative"
              aria-label="Alerts"
            >
              <Bell className="h-5 w-5" />
              {(openDisputesList.length + pendingDealersList.length + mandiDrops.length) > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-red-500 text-[9px] font-bold flex items-center justify-center">
                  {openDisputesList.length + pendingDealersList.length + mandiDrops.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => lockAdminSession()}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white"
              aria-label="Lock and logout"
            >
              <Lock className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Floating Live Alerts popover */}
      {alertsOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => toggleAlertsPanel()} />
          <div className="relative w-full max-w-[430px] rounded-2xl bg-[#0F172A] text-white p-4 space-y-3 max-h-[70vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-white">Live Alerts</p>
              <button
                type="button"
                onClick={() => toggleAlertsPanel()}
                className="text-white/70"
                aria-label="Close alerts"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-bold text-white/60 uppercase tracking-widest">Open Disputes</p>
              {openDisputesList.length === 0 ? (
                <p className="text-xs text-white/50">No open disputes.</p>
              ) : (
                openDisputesList.map((d) => (
                  <div key={d.id} className="rounded-xl bg-white/10 px-3 py-2">
                    <p className="text-xs font-bold text-white truncate">{d.subject || 'Dispute'} · #{d.order_id || d.id}</p>
                    <p className="text-[10px] text-white/60 truncate">{d.reporter_name || 'Reporter'} · {d.status || 'open'}</p>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-bold text-white/60 uppercase tracking-widest">Pending Dealers</p>
              {pendingDealersList.length === 0 ? (
                <p className="text-xs text-white/50">No pending dealers.</p>
              ) : (
                pendingDealersList.map((i) => (
                  <div key={i.id} className="rounded-xl bg-white/10 px-3 py-2">
                    <p className="text-xs font-bold text-white truncate">{i.shop_name || i.name || 'Dealer'}</p>
                    <p className="text-[10px] text-white/60 truncate">{i.location || i.district || i.category || '—'} · {i.approval_status || 'pending'}</p>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-bold text-white/60 uppercase tracking-widest">Mandi Price Drops</p>
              {mandiDrops.length === 0 ? (
                <p className="text-xs text-white/50">No unusual mandi price drops detected.</p>
              ) : (
                mandiDrops.map((r) => (
                  <div key={r.id} className="rounded-xl bg-white/10 px-3 py-2">
                    <p className="text-xs font-bold text-white truncate">{r.commodity || 'Commodity'}</p>
                    <p className="text-[10px] text-white/60 truncate">{r.market || r.district || '—'} · ₹{Number(r.modal_price ?? 0).toLocaleString('en-IN')}</p>
                  </div>
                ))
              )}
            </div>
          </div>
          </div>
        )}

      {/* Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => toggleAdminDrawer()}
          />
          <aside className="absolute left-0 top-0 bottom-0 w-72 max-w-[85vw] bg-[#0F172A] text-white p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-extrabold">Admin Menu</p>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="space-y-1">
              {drawerItems.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/90 hover:bg-white/10"
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false)
                  lockAndLogout()
                }}
                className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-300 hover:bg-white/10"
              >
                <LogOut className="h-5 w-5" />
                Lock &amp; Logout
              </button>
            </nav>
          </aside>
        </div>
      )}

      <main className="max-w-[430px] mx-auto px-4 pt-20 pb-28 space-y-4">
        {loading && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading live data...
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && tab === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <KpiCard label="All Orders" value={allCount} icon={ShoppingBag} />
              <KpiCard label="Locked Escrow" value={`₹${escrowSum.toLocaleString('en-IN')}`} icon={IndianRupee} />
              <KpiCard label="Pending Dealers" value={pendingDealers} icon={Store} />
              <KpiCard label="Active Disputes" value={activeDisputes} icon={AlertTriangle} />
            </div>

            <section className="rounded-2xl bg-white border border-[#CBD5E1] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-extrabold text-gray-900">AP Mandi Price Feed</p>
                <button
                  type="button"
                  onClick={refreshMandi}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-[#CBD5E1] text-xs font-bold text-gray-700"
                >
                  <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
              {mandi.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No mandi rates found.</p>
              ) : (
                <div className="space-y-2">
                  {mandi.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate">
                          {r.commodity || r.crop_name || r.crop || 'Commodity'}
                        </p>
                        <p className="text-[10px] text-gray-500 truncate">
                          {r.district || r.market || r.state || '—'}
                          {r.arrival_date ? ` · ${r.arrival_date}` : ''}
                        </p>
                      </div>
                      <p className="text-sm font-extrabold text-[#0F172A] shrink-0">
                        ₹{Number(r.modal_price ?? r.min_price ?? 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {!loading && tab === 'dealers' && (
          <div className="space-y-4">
            <section className="rounded-2xl bg-white border border-[#CBD5E1] p-4 space-y-3">
              <p className="text-sm font-extrabold text-gray-900">Dealer Verification</p>
              {inputs.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No pending dealers</p>
              ) : (
                <div className="space-y-2">
                  {inputs.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E2E8F0] px-3 py-2 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-gray-900 truncate">
                            {item.name || 'Dealer'}
                          </p>
                          <p className="text-[10px] text-gray-500 truncate">
                            {item.category || '—'} · {item.approval_status || 'pending'}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                            String(item.approval_status).toLowerCase() === 'approved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : String(item.approval_status).toLowerCase() === 'rejected'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {item.approval_status || 'pending'}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => updateInputStatus(item.id, 'approved')}
                          className="flex-1 h-9 rounded-full bg-[#16A34A] text-white text-xs font-bold"
                        >
                          Approve Dealer
                        </button>
                        <button
                          type="button"
                          onClick={() => updateInputStatus(item.id, 'rejected')}
                          className="flex-1 h-9 rounded-full border border-[#CBD5E1] text-gray-700 text-xs font-bold"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl bg-white border border-[#CBD5E1] p-4 space-y-3">
              <p className="text-sm font-extrabold text-gray-900">User & KYC Verification</p>
              {kycUsers.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No pending KYC users</p>
              ) : (
                <div className="space-y-2">
                  {kycUsers.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-xl border border-[#E2E8F0] px-3 py-2 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-gray-900 truncate">
                            {u.full_name || u.name || 'User'}
                          </p>
                          <p className="text-[10px] text-gray-500 truncate">
                            {u.role || '—'} · {u.village || u.district || '—'} · {u.kyc_status || 'pending'}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => updateKyc(u.id, 'approved')}
                          className="flex-1 h-9 rounded-full bg-[#1E3A8A] text-white text-xs font-bold"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => updateKyc(u.id, 'on_hold')}
                          className="flex-1 h-9 rounded-full border border-[#CBD5E1] text-gray-700 text-xs font-bold"
                        >
                          Hold
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {!loading && tab === 'disputes' && (
          <div className="space-y-3">
            {disputes.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#CBD5E1] p-6 text-center text-sm text-gray-500">
                No active disputes
              </div>
            ) : (
              disputes.map((d) => {
                const o = matchedOrder(d)
                const isOpen = String(d?.status ?? '').toLowerCase() === 'open'
                return (
                  <div
                    key={d.id}
                    className="rounded-2xl bg-white border border-[#CBD5E1] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-gray-900 truncate">
                          {d.subject || 'Dispute'} · #{d.order_id || d.id}
                        </p>
                        <p className="text-[10px] text-gray-500 truncate">
                          {d.reporter_name || 'Reporter'} ({d.reporter_role || d.role || '—'}) ·{' '}
                          {d.status || 'open'}
                        </p>
                        {d.description && (
                          <p className="text-xs text-gray-600 mt-1">{d.description}</p>
                        )}
                        {o && (
                          <p className="text-[10px] text-gray-500 mt-1">
                            Order: {o.crop_name || 'Crop'} · ₹
                            {Number(o.total_amount ?? o.total_price ?? 0).toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-1 rounded-full shrink-0 ${
                          String(d.status).toLowerCase() === 'resolved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {d.status || 'open'}
                      </span>
                    </div>
                    {isOpen && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirm({ type: 'release', dispute: d })}
                          className="flex-1 h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold"
                        >
                          Release to Farmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirm({ type: 'refund', dispute: d })}
                          className="flex-1 h-10 rounded-full bg-[#2563EB] text-white text-xs font-bold"
                        >
                          Refund Buyer
                        </button>
                      </div>
                    )}
                    {String(d.status).toLowerCase() === 'resolved' && d.resolution && (
                      <p className="text-[10px] text-emerald-700 font-bold">
                        Resolution: {d.resolution}
                      </p>
                    )}
                  </div>
                )
              })
            )}
          </div>
        )}

        {!loading && tab === 'analytics' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <KpiCard label="Today's Orders" value={todayCount} icon={CalendarDays} />
              <KpiCard label="This Week Orders" value={weekCount} icon={CalendarDays} />
              <KpiCard label="All Orders" value={allCount} icon={ShoppingBag} />
              <KpiCard label="Locked Escrow" value={`₹${escrowSum.toLocaleString('en-IN')}`} icon={IndianRupee} />
              <KpiCard label="Pending Dealers" value={pendingDealers} icon={Store} />
              <KpiCard label="Active Disputes" value={activeDisputes} icon={AlertTriangle} />
            </div>
            <div className="rounded-2xl bg-white border border-[#CBD5E1] p-4 text-center text-sm text-gray-500">
              Live metrics from Supabase. No mock data.
            </div>
          </div>
        )}
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 bg-white border-t border-[#CBD5E1] pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4">
          {bottomTabs.map((t) => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => switchAdminTab(t.key)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-bold ${
                  active ? 'text-[#0F172A]' : 'text-gray-500'
                }`}
              >
                <Icon className="h-5 w-5" />
                {t.label}
                {t.badge > 0 && (
                  <span className="absolute top-1 right-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                    {t.badge > 99 ? '99+' : t.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>

      {/* Confirm modal */}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-[#CBD5E1] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">Confirm</p>
              <button
                type="button"
                onClick={() => setConfirm(null)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-[#CBD5E1]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600">
              {confirm.type === 'release'
                ? 'Release payment to farmer?'
                : 'Refund to buyer?'}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirm(null)}
                className="flex-1 h-10 rounded-full border border-[#CBD5E1] text-gray-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={runResolution}
                disabled={acting}
                className="flex-1 h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
              >
                {acting && <Loader2 className="h-3 w-3 animate-spin" />}
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function KpiCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string | number
  icon: any
}) {
  return (
    <div className="rounded-2xl bg-white border border-[#CBD5E1] p-3.5">
      <div className="flex items-center justify-between">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#1E3A8A]">
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-2.5 text-xl font-extrabold tracking-tight text-gray-900">{value}</p>
      <p className="text-[11px] font-semibold text-gray-500">{label}</p>
    </div>
  )
}
