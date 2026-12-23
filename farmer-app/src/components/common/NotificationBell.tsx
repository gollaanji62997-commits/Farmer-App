'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Bell, Check, Loader2, Trash2 } from 'lucide-react'
import { useI18nStore } from '@/stores/i18n-store'
import { supabase } from '@/lib/supabase'
import { formatDate } from '@/lib/utils'
import {
  fetchAppNotifications,
  markAppNotificationRead,
  markAllAppNotificationsRead,
  subscribeAppNotifications,
  type AppNotification,
} from '@/lib/notifications-center'

type Role = 'farmer' | 'buyer' | 'admin'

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
  const [items, setItems] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [resolvedUserId, setResolvedUserId] = useState<string | undefined>(userId)
  const [refreshKey, setRefreshKey] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const isAdmin = role === 'admin'

  useEffect(() => {
    if (isAdmin) return
    if (resolvedUserId) return
    let active = true
    try {
      const raw = localStorage.getItem('ff_user')
      if (raw) {
        const parsed = JSON.parse(raw)
        const id = parsed?.id || parsed?.phone || parsed?.email || parsed?.name
        if (id && active) setResolvedUserId(String(id))
      }
    } catch {
      // ignore
    }
    return () => {
      active = false
    }
  }, [isAdmin, resolvedUserId])

  useEffect(() => {
    let active = true
    const load = async () => {
      if (!isAdmin && !resolvedUserId) {
        setItems([])
        return
      }
      setLoading(true)
      setError(false)
      try {
        const list = await fetchAppNotifications({
          userId: resolvedUserId,
          admin: isAdmin,
        })
        if (active) setItems(list)
      } catch (err) {
        console.error('Notifications fetch error:', err)
        if (active) {
          setItems([])
          setError(true)
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [isAdmin, resolvedUserId, refreshKey])

  useEffect(() => {
    if (!isAdmin && !resolvedUserId) return
    const unsub = subscribeAppNotifications(
      { userId: resolvedUserId, admin: isAdmin },
      (n) => {
        setItems((prev) => (prev.some((p) => p.id === n.id) ? prev : [n, ...prev]))
      },
    )
    return unsub
  }, [isAdmin, resolvedUserId])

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

  const markOneRead = useCallback(async (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
    try {
      await markAppNotificationRead(id)
    } catch {
      // ignore
    }
  }, [])

  const markAllRead = useCallback(async () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
    try {
      await markAllAppNotificationsRead({ userId: resolvedUserId, admin: isAdmin })
    } catch {
      // ignore
    }
  }, [isAdmin, resolvedUserId])

  const clearAll = useCallback(async () => {
    await markAllRead()
    setItems([])
  }, [markAllRead])

  const unreadCount = useMemo(() => items.filter((n) => !n.is_read).length, [items])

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
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={markAllRead}
                disabled={items.length === 0 || unreadCount === 0}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-farmer-700 hover:bg-farmer-50 disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" />
                {lang === 'te' ? 'అన్నీ చదివినట్లు' : 'Mark all read'}
              </button>
              <button
                type="button"
                onClick={clearAll}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {lang === 'te' ? 'క్లియర్' : 'Clear all'}
              </button>
            </div>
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
                {lang === 'te' ? 'నోటిఫికేషన్లు లోడ్ కాలేకపోయాయి.' : 'Could not load notifications.'}
              </p>
            )}

            {!loading && !error && items.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-gray-500">
                {lang === 'te' ? 'నోటిఫికేషన్లు ఏమీ లేవు.' : 'No notifications yet.'}
              </p>
            )}

            {!loading &&
              !error &&
              items.map((n) => (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.is_read) markOneRead(n.id)
                  }}
                  className={`flex items-start gap-3 border-b border-gray-50 px-4 py-3 transition-colors hover:bg-gray-50 cursor-pointer ${
                    !n.is_read ? 'bg-emerald-50/40' : ''
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-gray-900">{n.title}</span>
                      {!n.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />}
                    </span>
                    <span className="mt-0.5 block text-xs text-gray-600">{n.message}</span>
                    {n.order_id && (
                      <span className="mt-0.5 block text-[11px] text-gray-400">#{n.order_id}</span>
                    )}
                    <span className="mt-0.5 block text-[11px] text-gray-400">{formatDate(new Date(n.created_at))}</span>
                  </span>
                </div>
              ))}
          </div>

          <div className="border-t border-gray-100 p-2">
            <Link
              href={href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2 text-center text-xs font-semibold text-farmer-700 hover:bg-farmer-50"
            >
              {lang === 'te' ? 'చూడండి' : 'View'}
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
