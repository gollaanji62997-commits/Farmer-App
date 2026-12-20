export type StoredUserSession = {
  id: string
  name: string
  phone?: string
  email?: string
  role: 'FARMER' | 'BUYER'
  provider: 'demo' | 'supabase' | 'firebase'
  createdAt: string
  village?: string
  district?: string
  state?: string
  mainCrops?: string[]
  shopName?: string
  language?: string
  profileCompleted?: boolean
}

export type StoredAdminSession = {
  id: string
  name: string
  email: string
  provider: 'demo' | 'supabase' | 'firebase'
  createdAt: string
}

export const USER_SESSION_KEY = 'freshfarm_user_session'
export const ADMIN_SESSION_KEY = 'freshfarm_admin_session'

export function loadUserSession(): StoredUserSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(USER_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredUserSession
    if (!parsed || typeof parsed.id !== 'string' || (parsed.role !== 'FARMER' && parsed.role !== 'BUYER')) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function saveUserSession(session: StoredUserSession): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(USER_SESSION_KEY, JSON.stringify(session))
  } catch {
    // ignore storage errors
  }
}

export function clearUserSession(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(USER_SESSION_KEY)
  } catch {
    // ignore storage errors
  }
}

export function loadAdminSession(): StoredAdminSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredAdminSession
    if (!parsed || typeof parsed.id !== 'string') return null
    return parsed
  } catch {
    return null
  }
}

export function saveAdminSession(session: StoredAdminSession): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session))
  } catch {
    // ignore storage errors
  }
}

export function clearAdminSession(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(ADMIN_SESSION_KEY)
  } catch {
    // ignore storage errors
  }
}
