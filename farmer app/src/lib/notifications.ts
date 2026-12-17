'use client'

// Browser notification helpers. They degrade safely when the browser has no
// Notification API or when the user blocks permission.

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
