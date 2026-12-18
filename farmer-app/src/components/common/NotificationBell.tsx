'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Bell, Check, Loader2, Package, Clock, CheckCircle, XCircle } from 'lucide-react'
import { useI18nStore } from '@/stores/i18n-store'
import { supabase } from '@/lib/supabase'
import { fetchOrdersForFarmer, fetchOrdersForBuyer, type RemoteOrder } from '@/lib/orders'
import { formatCurrency, formatDate } from '@/lib/utils'

type Role = 'farmer' | 'buyer'

function getAlertKey(role: Role, order: RemoteOrder): string {
  return `${order.id}:${String(order.status).toLowerCase()}`
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'PENDING') return <Clock className="h-4 w-4 text-amber-600" />
  if (status === 'CONFIRMED') return <Package className="h-4 w-4 text-blue-600" />
  if (status === 'DELIVERED') return <CheckCircle className="h-4 w-4 text-green-600" />
  if (status === 'CANCELLED') return <XCircle className="h-4 w-4 text-red-600" />
  return <Package className="h-4 w-4 text-slate-500" />
}

export default function NotificationBell({
  role,
  userId,
  href,
}: {
  role: Role
  userId?: string
  href: string
}) {
  const lang = useI18nStore((s) => s.lang)
  const [open, setOpen] = useState(false)
  const [alerts, setAlerts] = useState<RemoteOrder[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [resolvedUserId, setResolvedUserId] = useState<string | undefined>(userId)
  const [readKeys, setReadKeys] = useState<string[]>([])
  const [refreshKey, setRefreshKey] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const storageKey = `order_alerts_read_v1_${role}_${resolvedUserId ?? 'guest'}`

  useEffect(() => {
    if (resolvedUserId) return
    let active = true
    supabase.auth
      .getUser()
      .then(({ data, error: authError }) => {
        if (authError) console.error('Auth getUser error:', authError)
        if (active && data.user?.id) setResolvedUserId(data.user.id)
      })
      .catch((err) => console.error('Auth getUser error:', err))
    return () => {
      active = false
    }
  }, [resolvedUserId])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const raw = window.localStorage.getItem(storageKey)
      const parsed = raw ? JSON.parse(raw) : []
      setReadKeys(Array.isArray(parsed) ? (parsed as string[]) : [])
    } catch {
      setReadKeys([])
    }
  }, [storageKey])

  useEffect(() => {
    let active = true
    const loadAlerts = async () => {
      if (!resolvedUserId) {
        setAlerts([])
        return
      }
      setLoading(true)
      setError(false)
      try {
        const list =
          role === 'farmer'
            ? await fetchOrdersForFarmer(resolvedUserId)
            : await fetchOrdersForBuyer(resolvedUserId)
        const filtered =
          role === 'farmer'
            ? list.filter((o) => o.status === 'PENDING')
            : list.filter((o) => ['CONFIRMED', 'DELIVERED', 'CANCELLED'].includes(o.status))
        if (active) setAlerts(filtered)
      } catch (err) {
        console.error('Order alerts fetch error:', err)
        if (active) {
          setAlerts([])
          setError(true)
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadAlerts()
    return () => {
      active = false
    }
  }, [role, resolvedUserId, refreshKey])

  useEffect(() => {
    if (!open) return
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const saveReadKeys = useCallback(
    (keys: string[]) => {
      const trimmed = keys.slice(-150)
      setReadKeys(trimmed)
      if (typeof window === 'undefined') return
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(trimmed))
      } catch {
        // ignore storage errors
      }
    },
    [storageKey],
  )

  const markAllRead = useCallback(() => {
    const merged = new Set(readKeys)
    for (const alert of alerts) {
      merged.add(getAlertKey(role, alert))
    }
    saveReadKeys(Array.from(merged))
  }, [alerts, readKeys, role, saveReadKeys])

  const markOneRead = useCallback(
    (key: string) => {
      if (readKeys.includes(key)) return
      saveReadKeys([...readKeys, key])
    },
    [readKeys, saveReadKeys],
  )

  const unreadCount = useMemo(() => {
    return alerts.filter((alert) => !readKeys.includes(getAlertKey(role, alert))).length
  }, [alerts, readKeys, role])

  const statusLabel = (status: string): string => {
    const map: Record<string, { en: string; te: string }> = {
      PENDING: { en: 'New order', te: 'కొత్త ఆర్డర్' },
      CONFIRMED: { en: 'Order confirmed', te: 'ఆర్డర్ ధృవీకరించబడింది' },
      DELIVERED: { en: 'Order delivered', te: 'ఆర్డర్ డెలివరీ అయ్యింది' },
      CANCELLED: { en: 'Order cancelled', te: 'ఆర్డర్ రద్దు చేయబడింది' },
    }
    const label = map[status] ?? { en: status, te: status }
    return lang === 'te' ? label.te : label.en
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev
            if (next) setRefreshKey((k) => k + 1)
            return next
          })
        }}
        className="relative p-2.5 rounded-xl hover:bg-gray-100 transition-colors"
        aria-label={lang === 'te' ? 'నోటిఫికేషన్లు' : 'Notifications'}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5 text-gray-600" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold leading-none text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-gray-200 bg-white shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
            <p className="text-sm font-semibold text-gray-900">
              {lang === 'te' ? 'నోటిఫికేషన్లు' : 'Notifications'}
            </p>
            <button
              type="button"
              onClick={markAllRead}
              disabled={alerts.length === 0 || unreadCount === 0}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-farmer-700 hover:bg-farmer-50 disabled:opacity-40"
            >
              <Check className="h-3.5 w-3.5" />
              {lang === 'te' ? 'అన్నీ చదివినట్లు గుర్తించండి' : 'Mark all read'}
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                {lang === 'te' ? 'లోడ్ అవుతోంది...' : 'Loading...'}
              </div>
            )}

            {!loading && error && (
              <p className="px-4 py-6 text-center text-sm text-red-600">
                {lang === 'te'
                  ? 'నోటిఫికేషన్లు లోడ్ కాలేకపోయాయి.'
                  : 'Could not load notifications.'}
              </p>
            )}

            {!loading && !error && alerts.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-gray-500">
                {role === 'farmer'
                  ? lang === 'te'
                    ? 'కొత్త ఆర్డర్ హెచ్చరికలు ఏమీ లేవు.'
                    : 'No new order alerts.'
                  : lang === 'te'
                  ? 'ఆర్డర్ అప్‌డేట్లు ఏమీ లేవు.'
                  : 'No order updates yet.'}
              </p>
            )}

            {!loading &&
              !error &&
              alerts.map((order) => {
                const key = getAlertKey(role, order)
                const unread = !readKeys.includes(key)
                const item = order.items[0]
                const cropName = order.cropName || item?.product?.name || 'Crop'
                const qty = item?.quantity ?? 0
                return (
                  <Link
                    key={key}
                    href={href}
                    onClick={() => {
                      markOneRead(key)
                      setOpen(false)
                    }}
                    className={`flex items-start gap-3 border-b border-gray-50 px-4 py-3 transition-colors hover:bg-gray-50 ${
                      unread ? 'bg-emerald-50/40' : ''
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">
                      <StatusIcon status={order.status} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-gray-900">
                          {statusLabel(order.status)}
                        </span>
                        {unread && <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-gray-600">
                        #{order.id} • {cropName} • {qty} kg • {formatCurrency(order.totalAmount)}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-gray-400">
                        {formatDate(order.createdAt)}
                      </span>
                    </span>
                  </Link>
                )
              })}
          </div>

          <div className="border-t border-gray-100 p-2">
            <Link
              href={href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2 text-center text-xs font-semibold text-farmer-700 hover:bg-farmer-50"
            >
              {role === 'farmer'
                ? lang === 'te'
                  ? 'డాష్‌బోర్డ్ చూడండి'
                  : 'View dashboard'
                : lang === 'te'
                ? 'ఆర్డర్లు చూడండి'
                : 'View my orders'}
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
