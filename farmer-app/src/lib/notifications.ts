'use client'

// Browser notification helpers. They degrade safely when the browser has no
// Notification API or when the user blocks permission.
// Also contains hooks for WhatsApp click-to-chat and Firebase Cloud Messaging
// (FCM) so order events can be wired to push notifications later.

import { buildWhatsAppUrl } from '@/lib/contact'

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported'

const PREF_KEY = 'farmer_browser_notifications_v1'

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.Notification !== 'undefined'
}

export function getNotificationPermission(): NotificationPermissionState {
  if (!notificationsSupported()) return 'unsupported'
  try {
    return window.Notification.permission
  } catch {
    return 'unsupported'
  }
}

export function getNotificationPref(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(PREF_KEY) === '1'
  } catch {
    return false
  }
}

export function setNotificationPref(enabled: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PREF_KEY, enabled ? '1' : '0')
  } catch {
    // ignore storage errors
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!notificationsSupported()) return 'unsupported'
  try {
    if (window.Notification.permission === 'granted') {
      setNotificationPref(true)
      return 'granted'
    }
    if (window.Notification.permission === 'denied') {
      setNotificationPref(false)
      return 'denied'
    }
    const result = await window.Notification.requestPermission()
    setNotificationPref(result === 'granted')
    return result
  } catch {
    return 'unsupported'
  }
}

export function sendBrowserNotification(title: string, body?: string, url?: string): boolean {
  if (!notificationsSupported()) return false
  if (getNotificationPermission() !== 'granted') return false
  if (!getNotificationPref()) return false
  try {
    const notification = new window.Notification(title, {
      body,
      tag: 'freshfarm-order-alert',
      icon: '/icons/icon.svg',
      badge: '/icons/icon.svg',
    })
    notification.onclick = () => {
      try {
        window.focus()
        if (url) window.location.assign(url)
      } catch {
        // ignore focus errors
      }
      notification.close()
    }
    return true
  } catch {
    return false
  }
}

export interface OrderNotificationPayload {
  buyerId: string
  itemCount: number
  totalAmount: number
  lang?: 'en' | 'te'
  orderId?: string
  /** Farmer phone number, when available, for WhatsApp click-to-chat. */
  farmerPhone?: string | null
}

/** WhatsApp click-to-chat link for a new order message. Empty when phone is missing. */
export function buildOrderWhatsAppUrl(
  phone: string | null | undefined,
  payload: Pick<OrderNotificationPayload, 'itemCount' | 'totalAmount' | 'orderId' | 'lang'>,
): string {
  if (!phone) return ''
  const message =
    payload.lang === 'te'
      ? `నమస్కారం, కొత్త ఆర్డర్ వచ్చింది.${payload.orderId ? ` ఆర్డర్ #${payload.orderId}.` : ''} వస్తువులు: ${payload.itemCount}, మొత్తం: ₹${payload.totalAmount}.`
      : `Hello, you have a new order.${payload.orderId ? ` Order #${payload.orderId}.` : ''} Items: ${payload.itemCount}, Total: ₹${payload.totalAmount}.`
  return buildWhatsAppUrl(phone, message)
}

export type FcmPushHook = (payload: OrderNotificationPayload) => void | Promise<void>

let fcmPushHook: FcmPushHook | null = null

/**
 * Register a Firebase Cloud Messaging sender. A future integration can call
 * this with a function that posts the payload to your FCM send endpoint or
 * uses firebase/messaging getToken() + sendEachForMulticast().
 */
export function registerFcmPushHook(hook: FcmPushHook | null): void {
  fcmPushHook = hook
}

/** Fire a new-order event for browser notification + FCM hook (when registered). */
export function notifyNewOrder(payload: OrderNotificationPayload): void {
  const title = payload.lang === 'te' ? 'కొత్త ఆర్డర్ వచ్చింది' : 'New order placed'
  const body =
    payload.lang === 'te'
      ? `${payload.itemCount} వస్తువులు • ₹${payload.totalAmount}`
      : `${payload.itemCount} item(s) • ₹${payload.totalAmount}`

  sendBrowserNotification(title, body, '/buyer/orders')

  if (fcmPushHook) {
    try {
      const result = fcmPushHook(payload)
      if (result && typeof (result as Promise<void>).catch === 'function') {
        ;(result as Promise<void>).catch(() => {
          // Push is best-effort and must never break the order flow.
        })
      }
    } catch {
      // Ignore hook errors.
    }
  }
}
