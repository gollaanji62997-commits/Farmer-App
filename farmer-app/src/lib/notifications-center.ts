'use client'

import { supabase } from '@/lib/supabase'

export interface AppNotification {
  id: string
  user_id: string | null
  role: string | null
  title: string
  message: string
  order_id: string | null
  is_read: boolean
  created_at: string
}

function normalize(row: Record<string, unknown>): AppNotification {
  return {
    id: String(row.id ?? ''),
    user_id: row.user_id === null || row.user_id === undefined ? null : String(row.user_id),
    role: row.role === null || row.role === undefined ? null : String(row.role),
    title: String(row.title ?? ''),
    message: String(row.message ?? ''),
    order_id: row.order_id === null || row.order_id === undefined ? null : String(row.order_id),
    is_read: Boolean(row.is_read),
    created_at: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  }
}

export async function fetchAppNotifications(opts: {
  userId?: string
  admin?: boolean
}): Promise<AppNotification[]> {
  let q = supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50)
  if (opts.admin) {
    q = q.eq('role', 'admin')
  } else if (opts.userId) {
    q = q.eq('user_id', opts.userId)
  }
  const { data, error } = await q
  if (error) throw error
  return (data ?? []).map((r) => normalize(r as Record<string, unknown>))
}

export async function createAppNotification(payload: {
  user_id?: string | null
  role?: string | null
  title: string
  message: string
  order_id?: string | null
}): Promise<void> {
  const base: Record<string, unknown> = {
    title: payload.title,
    message: payload.message,
    is_read: false,
  }
  if (payload.user_id !== undefined) base.user_id = payload.user_id
  if (payload.role !== undefined) base.role = payload.role
  if (payload.order_id !== undefined) base.order_id = payload.order_id

  const current = { ...base }
  for (let attempt = 0; attempt < 12; attempt++) {
    const { error } = await supabase.from('notifications').insert(current)
    if (!error) return
    const msg = error.message || ''
    const match =
      msg.match(/Could not find the '([^']+)' column/) ||
      msg.match(/column [^.]*\.(\\w+) does not exist/)
    const missingCol = match?.[1]
    if (missingCol && Object.prototype.hasOwnProperty.call(current, missingCol)) {
      delete current[missingCol]
      continue
    }
    console.error('notification insert error:', error)
    return
  }
}

export async function markAppNotificationRead(id: string): Promise<void> {
  await supabase.from('notifications').update({ is_read: true }).eq('id', id)
}

export async function markAllAppNotificationsRead(opts: { userId?: string; admin?: boolean }): Promise<void> {
  let q = supabase.from('notifications').update({ is_read: true }).eq('is_read', false)
  if (opts.admin) {
    q = q.eq('role', 'admin')
  } else if (opts.userId) {
    q = q.eq('user_id', opts.userId)
  }
  await q
}

export function subscribeAppNotifications(
  opts: { userId?: string; admin?: boolean },
  onInsert: (n: AppNotification) => void,
): () => void {
  const channel = supabase.channel(`app-notifications-${opts.admin ? 'admin' : opts.userId ?? 'guest'}`)
  channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
    const row = payload.new as Record<string, unknown>
    const matches = opts.admin ? row.role === 'admin' : row.user_id === opts.userId
    if (matches) onInsert(normalize(row))
  })
  channel.subscribe()
  return () => {
    supabase.removeChannel(channel)
  }
}
