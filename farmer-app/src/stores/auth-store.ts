import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { User, UserRole } from '@/types'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { resetCartOnLogout, switchCartUser } from '@/stores/cart-store'
import { isUserRole } from '@/lib/auth-routes'
import { useUserStore } from '@/stores/useUserStore'
import { useLanguageStore } from '@/stores/useLanguageStore'
import {
  loadUserSession,
  saveUserSession,
  clearUserSession,
  type StoredUserSession,
} from '@/lib/session'

export interface RegisterResult {
  success: boolean
  error?: string
  warning?: string
  /** True when the email is already registered. The UI links to /login. */
  existingAccount?: boolean
  /** True when sign-up succeeded but email confirmation is still required. */
  needsEmailConfirmation?: boolean
}

export interface OtpResult {
  success: boolean
  demo: boolean
  error?: string
}

interface AuthStore {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  /** Zustand persist rehydration finished. */
  hydrated: boolean
  /** First auth check finished (success or failure). */
  initialized: boolean
  /** Auth check is running right now. */
  initializing: boolean
  /** Fatal auth load error. Layouts show a retry banner instead of a blank page. */
  authError: string | null
  /** Profile fetch/save problem that did not block login. */
  profileWarning: string | null
  /** Phone number being verified with an OTP. */
  pendingPhone: string | null
  login: (email: string, password: string, expectedRole?: 'FARMER' | 'BUYER') => Promise<boolean>
  register: (email: string, password: string, name: string, role: UserRole, phone?: string, village?: string) => Promise<RegisterResult>
  sendOtp: (phone: string) => Promise<OtpResult>
  verifyOtp: (phone: string, otp: string) => Promise<OtpResult>
  setUserRole: (role: 'FARMER' | 'BUYER') => void
  logout: () => Promise<void>
  updateProfile: (updates: Partial<User>) => void
  initialize: (force?: boolean) => Promise<void>
}

interface ProfileRow {
  id: string
  full_name?: string | null
  role?: string | null
  phone?: string | null
  village?: string | null
  created_at?: string | null
}

interface AuthUserLike {
  id: string
  email?: string | null
  user_metadata?: Record<string, unknown> | null
  created_at?: string
  identities?: unknown[] | null
}

const AUTH_TIMEOUT_MS = 8000
const DEMO_OTP = '123456'

export function isSmsGatewayConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SMS_GATEWAY_ENABLED === 'true' ||
      process.env.NEXT_PUBLIC_SMS_GATEWAY ||
      process.env.NEXT_PUBLIC_SMS_PROVIDER ||
      process.env.NEXT_PUBLIC_SMS_GATEWAY_URL,
  )
}

function withTimeout<T>(promise: PromiseLike<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out. Check your connection and try again.`))
    }, ms)
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (reason) => {
        clearTimeout(timer)
        reject(reason)
      },
    )
  })
}

function toRole(value: unknown, fallback: UserRole): UserRole {
  return isUserRole(value) ? (String(value).toUpperCase() as UserRole) : fallback
}

async function saveProfile(payload: {
  id: string
  full_name: string
  phone: string
  village: string
  role: string
}): Promise<string | null> {
  const attempts: Array<Record<string, string>> = [
    payload,
    { id: payload.id, full_name: payload.full_name, role: payload.role },
    { id: payload.id, full_name: payload.full_name },
    { id: payload.id },
  ]

  let lastMessage = ''
  for (const attempt of attempts) {
    const { error } = await supabase.from('profiles').upsert(attempt, { onConflict: 'id' })
    if (!error) return null
    lastMessage = error.message || String(error)
    console.error('Profile upsert error:', error)
  }
  return lastMessage
}

async function fetchProfile(userId: string): Promise<{ profile: ProfileRow | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, phone, village, created_at')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      console.error('Profile fetch error:', error)
      return { profile: null, error: error.message || String(error) }
    }
    return { profile: (data as ProfileRow | null) ?? null, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('Profile fetch exception:', err)
    return { profile: null, error: message }
  }
}

function buildUser(authUser: AuthUserLike, profile: ProfileRow | null, fallbackEmail: string): User {
  const rawRole = String(profile?.role ?? 'FARMER').toUpperCase()
  const role: UserRole = rawRole === 'ADMIN' || rawRole === 'FARMER' || rawRole === 'BUYER' ? rawRole : 'FARMER'
  const email = authUser.email || fallbackEmail
  return {
    id: authUser.id,
    email,
    name: profile?.full_name || email.split('@')[0] || 'User',
    role,
    phone: profile?.phone || undefined,
    address: profile?.village || undefined,
    createdAt: authUser.created_at ? new Date(authUser.created_at) : new Date(),
    updatedAt: new Date(),
  }
}

async function resolveProfile(
  authUser: AuthUserLike,
  fallbackRole: UserRole,
): Promise<{ profile: ProfileRow; warning: string | null }> {
  const { profile, error: fetchError } = await fetchProfile(authUser.id)
  if (profile) return { profile, warning: null }

  const meta = (authUser.user_metadata || {}) as Record<string, unknown>
  const role = toRole(meta.role, fallbackRole)
  const email = authUser.email || ''
  const fullName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : email.split('@')[0] || 'User'
  const phone = typeof meta.phone === 'string' ? meta.phone : ''
  const village = typeof meta.village === 'string' ? meta.village : ''

  const fallback: ProfileRow = {
    id: authUser.id,
    full_name: fullName,
    role: role.toLowerCase(),
    phone,
    village,
  }

  const saveError = await saveProfile({
    id: authUser.id,
    full_name: fullName,
    phone,
    village,
    role: role.toLowerCase(),
  })

  const warning =
    fetchError || saveError
      ? 'Could not load or create your profile. Using a temporary fallback profile. You can retry from the banner.'
      : null
  return { profile: fallback, warning }
}

function isMissingSessionError(error: { name?: string; message?: string } | null | undefined): boolean {
  if (!error) return false
  const name = error.name || ''
  const msg = (error.message || '').toLowerCase()
  return (
    name === 'AuthSessionMissingError' ||
    msg.includes('session missing') ||
    msg.includes('not authenticated') ||
    msg.includes('auth session missing')
  )
}

function isExistingAccountError(message: string): boolean {
  const lower = message.toLowerCase()
  return (
    lower.includes('already registered') ||
    lower.includes('already exists') ||
    lower.includes('user already') ||
    lower.includes('email exists')
  )
}

function isRateLimitError(error: { status?: number; code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false
  const lower = (error.message || '').toLowerCase()
  const code = (error.code || '').toLowerCase()
  return (
    error.status === 429 ||
    code.includes('rate_limit') ||
    lower.includes('rate limit') ||
    lower.includes('rate_limit') ||
    lower.includes('too many') ||
    lower.includes('429')
  )
}

function syncAppRole(role: UserRole): void {
  if (role === 'FARMER') {
    useUserStore.getState().setRole('farmer')
  } else if (role === 'BUYER') {
    useUserStore.getState().setRole('buyer')
  }
}

function userFromSession(session: StoredUserSession): User {
  return {
    id: session.id,
    email: session.email || `${session.phone || 'user'}@phone.freshfarm`,
    name: session.name || 'User',
    role: session.role === 'BUYER' ? 'BUYER' : 'FARMER',
    phone: session.phone,
    createdAt: new Date(session.createdAt),
    updatedAt: new Date(session.createdAt),
  }
}

function cleanPhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10)
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      hydrated: false,
      initialized: false,
      initializing: false,
      authError: null,
      profileWarning: null,
      pendingPhone: null,

      login: async (email: string, password: string, expectedRole?: 'FARMER' | 'BUYER') => {
        set({ isLoading: true, authError: null, profileWarning: null })
        try {
          const { data, error } = await withTimeout(
            supabase.auth.signInWithPassword({ email: email.trim(), password }),
            AUTH_TIMEOUT_MS,
            'Login',
          )

          if (error || !data.user) {
            if (error) console.error('Supabase login error:', error)
            set({ isLoading: false })
            return false
          }

          const { profile, warning } = await resolveProfile(data.user, 'FARMER')
          const user = buildUser(data.user, profile, email.trim())

          // Admin accounts must not be used inside the user app.
          if (user.role === 'ADMIN') {
            await supabase.auth.signOut().catch(() => {})
            set({ isLoading: false, authError: 'Admin accounts must use the Admin Portal at /admin/login.' })
            return false
          }

          if (expectedRole && user.role !== expectedRole) {
            await supabase.auth.signOut().catch(() => {})
            const message =
              expectedRole === 'FARMER'
                ? 'This email is not registered as a Farmer account.'
                : 'This email is not registered as a Buyer account.'
            set({ isLoading: false, authError: message })
            return false
          }

          saveUserSession({
            id: user.id,
            name: user.name,
            phone: user.phone,
            email: user.email,
            role: user.role === 'BUYER' ? 'BUYER' : 'FARMER',
            provider: 'supabase',
            createdAt: new Date().toISOString(),
          })
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            hydrated: true,
            initialized: true,
            initializing: false,
            authError: null,
            profileWarning: warning,
          })
          syncAppRole(user.role)
          switchCartUser(user.id)
          return true
        } catch (err) {
          console.error('Login error:', err)
          set({ isLoading: false })
          return false
        }
      },

      register: async (
        email: string,
        password: string,
        name: string,
        role: UserRole,
        phone?: string,
        village?: string,
      ): Promise<RegisterResult> => {
        set({ isLoading: true })
        try {
          const dbRole = role === 'FARMER' ? 'farmer' : 'buyer'

          const { data, error } = await withTimeout(
            supabase.auth.signUp({
              email: email.trim(),
              password,
              options: {
                data: {
                  full_name: name,
                  role: dbRole,
                  phone: phone || '',
                  village: village || '',
                },
              },
            }),
            AUTH_TIMEOUT_MS,
            'Sign up',
          )

          if (error) {
            console.error('Supabase signup error:', error)
            const message = error.message || String(error)

            if (isRateLimitError(error)) {
              set({ isLoading: false })
              return {
                success: false,
                error: 'Too many signup attempts right now. Please wait a few minutes and try again.',
              }
            }
            if (isExistingAccountError(message)) {
              set({ isLoading: false })
              return { success: false, error: 'Account already exists, please log in.', existingAccount: true }
            }
            set({ isLoading: false })
            return { success: false, error: message }
          }

          if (!data.user) {
            const message = 'Sign up failed: the server returned no user.'
            console.error(message)
            set({ isLoading: false })
            return { success: false, error: message }
          }

          const identities = data.user.identities
          if (Array.isArray(identities) && identities.length === 0) {
            set({ isLoading: false })
            return { success: false, error: 'Account already exists, please log in.', existingAccount: true }
          }

          if (!data.session) {
            set({ isLoading: false })
            return {
              success: false,
              error: 'Account created. Check your email to confirm your account, then log in.',
              needsEmailConfirmation: true,
            }
          }

          const profileError = await saveProfile({
            id: data.user.id,
            full_name: name,
            phone: phone || '',
            village: village || '',
            role: dbRole,
          })
          if (profileError) {
            console.error('Profile save error:', profileError)
          }

          const fallbackProfile: ProfileRow = {
            id: data.user.id,
            full_name: name,
            role: dbRole,
            phone: phone || '',
            village: village || '',
          }
          const user = buildUser(data.user, fallbackProfile, email.trim())

          saveUserSession({
            id: user.id,
            name: user.name,
            phone: user.phone,
            email: user.email,
            role: user.role === 'BUYER' ? 'BUYER' : 'FARMER',
            provider: 'supabase',
            createdAt: new Date().toISOString(),
          })
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            hydrated: true,
            initialized: true,
            initializing: false,
            authError: null,
            profileWarning: profileError
              ? 'Your account was created, but your profile could not be saved. Some features may be limited.'
              : null,
          })
          syncAppRole(user.role)
          switchCartUser(user.id)
          return { success: true, warning: profileError || undefined }
        } catch (err) {
          console.error('Register error:', err)
          set({ isLoading: false })
          const message = err instanceof Error ? err.message : String(err)
          return { success: false, error: message }
        }
      },

      sendOtp: async (phone: string) => {
        const digits = cleanPhone(phone)
        if (!/^[6-9]\d{9}$/.test(digits)) {
          return { success: false, demo: false, error: 'Enter a valid 10-digit Indian mobile number.' }
        }

        const demo = !isSmsGatewayConfigured() || !isSupabaseConfigured
        if (demo) {
          set({ pendingPhone: digits, isLoading: false })
          return { success: true, demo: true }
        }

        set({ isLoading: true, authError: null })
        try {
          const { error } = await withTimeout(
            supabase.auth.signInWithOtp({ phone: `+91${digits}` }),
            AUTH_TIMEOUT_MS,
            'Send OTP',
          )
          set({ isLoading: false })
          if (error) {
            console.error('Supabase signInWithOtp error:', error)
            return { success: false, demo: false, error: error.message || 'Could not send OTP. Try again.' }
          }
          set({ pendingPhone: digits })
          return { success: true, demo: false }
        } catch (err) {
          set({ isLoading: false })
          const message = err instanceof Error ? err.message : String(err)
          return { success: false, demo: false, error: message }
        }
      },

      verifyOtp: async (phone: string, otp: string) => {
        const digits = cleanPhone(phone)
        if (!/^[6-9]\d{9}$/.test(digits)) {
          return { success: false, demo: false, error: 'Enter a valid 10-digit Indian mobile number.' }
        }
        if (!/^\d{6}$/.test(otp)) {
          return { success: false, demo: false, error: 'Enter the 6-digit OTP.' }
        }

        const demo = !isSmsGatewayConfigured() || !isSupabaseConfigured
        if (demo) {
          if (otp !== DEMO_OTP) {
            return { success: false, demo: true, error: 'Incorrect OTP. Demo OTP is 123456.' }
          }
          const id = `demo-${digits}`
          const session: StoredUserSession = {
            id,
            name: `Farmer ${digits.slice(-4)}`,
            phone: digits,
            role: 'FARMER',
            provider: 'demo',
            createdAt: new Date().toISOString(),
          }
          saveUserSession(session)
          const user = userFromSession(session)
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            hydrated: true,
            initialized: true,
            initializing: false,
            authError: null,
            profileWarning: null,
            pendingPhone: digits,
          })
          syncAppRole(user.role)
          switchCartUser(user.id)
          return { success: true, demo: true }
        }

        set({ isLoading: true, authError: null })
        try {
          const { data, error } = await withTimeout(
            supabase.auth.verifyOtp({ phone: `+91${digits}`, token: otp, type: 'sms' }),
            AUTH_TIMEOUT_MS,
            'Verify OTP',
          )
          if (error || !data.user) {
            set({ isLoading: false })
            return { success: false, demo: false, error: error?.message || 'Could not verify OTP. Try again.' }
          }

          const { profile, warning } = await resolveProfile(data.user, 'FARMER')
          const user = buildUser(data.user, profile, data.user.email || `${digits}@phone.freshfarm`)

          if (user.role === 'ADMIN') {
            await supabase.auth.signOut().catch(() => {})
            set({ isLoading: false, authError: 'Admin accounts must use the Admin Portal at /admin/login.' })
            return { success: false, demo: false, error: 'Admin accounts must use the Admin Portal at /admin/login.' }
          }

          saveUserSession({
            id: user.id,
            name: user.name,
            phone: digits,
            email: user.email,
            role: user.role === 'BUYER' ? 'BUYER' : 'FARMER',
            provider: 'supabase',
            createdAt: new Date().toISOString(),
          })
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            hydrated: true,
            initialized: true,
            initializing: false,
            authError: null,
            profileWarning: warning,
            pendingPhone: digits,
          })
          syncAppRole(user.role)
          switchCartUser(user.id)
          return { success: true, demo: false }
        } catch (err) {
          set({ isLoading: false })
          const message = err instanceof Error ? err.message : String(err)
          return { success: false, demo: false, error: message }
        }
      },

      setUserRole: (role: 'FARMER' | 'BUYER') => {
        const { user } = get()
        if (!user) return
        const nextRole: UserRole = role === 'BUYER' ? 'BUYER' : 'FARMER'
        const nextUser = { ...user, role: nextRole, updatedAt: new Date() }
        set({ user: nextUser })
        const stored = loadUserSession()
        if (stored) {
          saveUserSession({ ...stored, role: nextRole })
        }
        syncAppRole(nextRole)
      },

      logout: async () => {
        try {
          await supabase.auth.signOut()
        } catch (err) {
          console.error('Supabase signOut error:', err)
        }
        try {
          const { auth } = await import('@/lib/firebase')
          if (auth) {
            const { signOut } = await import('firebase/auth')
            await signOut(auth)
          }
        } catch (err) {
          console.error('Firebase signOut error:', err)
        }
        clearUserSession()
        set({
          user: null,
          isAuthenticated: false,
          authError: null,
          profileWarning: null,
          pendingPhone: null,
        })
        useUserStore.getState().setRole('farmer')
        resetCartOnLogout()
      },

      updateProfile: (updates: Partial<User>) => {
        const { user } = get()
        if (user) {
          const next = { ...user, ...updates, updatedAt: new Date() }
          set({ user: next })
          const stored = loadUserSession()
          if (stored) {
            saveUserSession({
              ...stored,
              name: updates.name ?? stored.name,
              phone: updates.phone ?? stored.phone,
              role: (updates.role === 'BUYER' ? 'BUYER' : updates.role === 'FARMER' ? 'FARMER' : stored.role),
            })
          }
        }
      },

      initialize: async (force = false) => {
        if (get().initializing) return
        if (!force && get().initialized) return

        set({ initializing: true, authError: null })

        const stored = loadUserSession()

        // Firebase / localStorage sessions do not use Supabase Auth.
        // Hydrate from the stored session and skip supabase.auth.getUser().
        const hasLocalUser = typeof window !== 'undefined' && Boolean(window.localStorage.getItem('ff_user'))
        if (stored?.provider === 'firebase' || (!stored && hasLocalUser)) {
          if (stored) {
            const user = userFromSession(stored)
            set({
              user,
              isAuthenticated: true,
              isLoading: false,
              hydrated: true,
              initialized: true,
              initializing: false,
              authError: null,
              profileWarning: null,
            })
            syncAppRole(user.role)
            switchCartUser(user.id)
            return
          }
          try {
            const raw = window.localStorage.getItem('ff_user')
            if (raw) {
              const parsed = JSON.parse(raw)
              const id = parsed?.id || parsed?.phone || parsed?.email || parsed?.name
              if (id) {
                const role: UserRole = parsed?.role === 'buyer' ? 'BUYER' : 'FARMER'
                const user: User = {
                  id: String(id),
                  email: parsed?.email || `${id}@local.freshfarm`,
                  name: parsed?.name || 'User',
                  role,
                  phone: parsed?.phone,
                  address: parsed?.village,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                }
                set({
                  user,
                  isAuthenticated: true,
                  isLoading: false,
                  hydrated: true,
                  initialized: true,
                  initializing: false,
                  authError: null,
                  profileWarning: null,
                })
                syncAppRole(user.role)
                switchCartUser(user.id)
                return
              }
            }
          } catch {
            // ignore
          }
        }

        // Demo sessions do not need the network. Hydrate immediately.
        if (stored?.provider === 'demo') {
          const user = userFromSession(stored)
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            hydrated: true,
            initialized: true,
            initializing: false,
            authError: null,
            profileWarning: null,
          })
          syncAppRole(user.role)
          switchCartUser(user.id)
          return
        }

        // Hydrate quickly from a stored Supabase/Firebase session to avoid flashing login.
        if (stored?.provider === 'supabase' || stored?.provider === 'firebase') {
          const user = userFromSession(stored)
          set({ user, isAuthenticated: true, hydrated: true })
          syncAppRole(user.role)
        }

        try {
          const { data, error } = await withTimeout(supabase.auth.getUser(), AUTH_TIMEOUT_MS, 'Session check')

          if (error) {
            if (isMissingSessionError(error)) {
              if (stored) {
                clearUserSession()
                set({
                  user: null,
                  isAuthenticated: false,
                  initializing: false,
                  initialized: true,
                  hydrated: true,
                  authError: null,
                  profileWarning: null,
                })
                return
              }
              set({
                user: null,
                isAuthenticated: false,
                initializing: false,
                initialized: true,
                hydrated: true,
                authError: null,
                profileWarning: null,
              })
              return
            }
            console.error('Auth getUser error:', error)
            if (stored) {
              set({
                initializing: false,
                initialized: true,
                hydrated: true,
                authError: null,
                profileWarning: null,
              })
              return
            }
            set({
              initializing: false,
              initialized: true,
              hydrated: true,
              authError: error.message || 'Could not check your login session.',
            })
            return
          }

          if (!data.user) {
            if (stored) {
              clearUserSession()
              set({
                user: null,
                isAuthenticated: false,
                initializing: false,
                initialized: true,
                hydrated: true,
                authError: null,
                profileWarning: null,
              })
              return
            }
            set({
              user: null,
              isAuthenticated: false,
              initializing: false,
              initialized: true,
              hydrated: true,
              authError: null,
              profileWarning: null,
            })
            return
          }

          const { profile, warning } = await resolveProfile(data.user, stored?.role ?? 'FARMER')
          const user = buildUser(data.user, profile, data.user.email || `${stored?.phone ?? 'user'}@phone.freshfarm`)

          if (user.role === 'ADMIN') {
            await supabase.auth.signOut().catch(() => {})
            if (!stored) {
              clearUserSession()
              set({
                user: null,
                isAuthenticated: false,
                initializing: false,
                initialized: true,
                hydrated: true,
                authError: null,
                profileWarning: null,
              })
            } else {
              set({
                initializing: false,
                initialized: true,
                hydrated: true,
                authError: null,
                profileWarning: null,
              })
            }
            return
          }

          saveUserSession({
            id: user.id,
            name: user.name,
            phone: stored?.phone ?? user.phone,
            email: user.email,
            role: user.role === 'BUYER' ? 'BUYER' : 'FARMER',
            provider: 'supabase',
            createdAt: stored?.createdAt || new Date().toISOString(),
          })
          set({
            user,
            isAuthenticated: true,
            initializing: false,
            initialized: true,
            hydrated: true,
            authError: null,
            profileWarning: warning,
          })
          syncAppRole(user.role)
          switchCartUser(user.id)
        } catch (err) {
          console.error('Auth initialize error:', err)
          if (stored) {
            set({
              initializing: false,
              initialized: true,
              hydrated: true,
              authError: null,
              profileWarning: null,
            })
            return
          }
          const message = err instanceof Error ? err.message : String(err)
          set({
            initializing: false,
            initialized: true,
            hydrated: true,
            authError: message || 'Could not check your login session.',
          })
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
      onRehydrateStorage: () => () => {
        if (typeof window === 'undefined') return
        setTimeout(() => {
          useAuthStore.setState({ hydrated: true })
        }, 0)
      },
    },
  ),
)
