import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createClient } from '@supabase/supabase-js'
import { clearAdminSession, saveAdminSession, type StoredAdminSession } from '@/lib/session'

export interface AdminUser {
  id: string
  name: string
  email: string
}

export const ADMIN_DEMO_ID = 'admin@freshfarm.ai'
export const ADMIN_DEMO_PASSWORD = 'admin123'
export const ADMIN_DEMO_ENABLED =
  process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_ADMIN_DEMO_MODE !== 'false'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const adminSupabase =
  supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('placeholder') && !supabaseUrl.includes('your-project')
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          storageKey: 'freshfarm-admin-auth-session',
        },
      })
    : null

interface AdminStore {
  admin: AdminUser | null
  isAuthenticated: boolean
  hydrated: boolean
  isLoading: boolean
  error: string | null
  login: (adminId: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
}

const AUTH_TIMEOUT_MS = 6000

function withTimeout<T>(promise: PromiseLike<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out.`)), ms)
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

export const useAdminStore = create<AdminStore>()(
  persist(
    (set) => ({
      admin: null,
      isAuthenticated: false,
      hydrated: false,
      isLoading: false,
      error: null,

      login: async (adminId: string, password: string) => {
        const id = adminId.trim()
        if (!id || !password) {
          set({ isLoading: false, error: 'Enter your Admin ID and password.' })
          return false
        }
        set({ isLoading: true, error: null })

        // Demo admin (clearly labeled) for testing without a Supabase admin row.
        if (ADMIN_DEMO_ENABLED && id.toLowerCase() === ADMIN_DEMO_ID && password === ADMIN_DEMO_PASSWORD) {
          const admin: AdminUser = { id: 'admin-demo', name: 'Prasad Rao', email: ADMIN_DEMO_ID }
          saveAdminSession({ id: admin.id, name: admin.name, email: admin.email, provider: 'demo', createdAt: new Date().toISOString() })
          set({ admin, isAuthenticated: true, isLoading: false, error: null })
          return true
        }

        // Otherwise try Supabase email/password when a client is available.
        if (adminSupabase && id.includes('@')) {
          try {
            const { data, error } = await withTimeout(
              adminSupabase.auth.signInWithPassword({ email: id, password }),
              AUTH_TIMEOUT_MS,
              'Admin login',
            )
            if (error || !data.user) {
              set({ isLoading: false, error: error?.message || 'Invalid Admin ID or password.' })
              return false
            }
            let name = data.user.email?.split('@')[0] || 'Admin'
            let role = String(data.user.user_metadata?.role ?? '').toUpperCase()
            try {
              const { data: profile } = await withTimeout(
                adminSupabase.from('profiles').select('role, full_name').eq('id', data.user.id).maybeSingle(),
                AUTH_TIMEOUT_MS,
                'Admin profile',
              )
              if (profile) {
                role = String((profile as { role?: string }).role ?? role).toUpperCase()
                name = (profile as { full_name?: string }).full_name || name
              }
            } catch {
              // ignore profile lookup errors
            }
            if (role !== 'ADMIN') {
              await adminSupabase.auth.signOut().catch(() => {})
              set({ isLoading: false, error: 'This account is not an admin account. Use the Farmer/Buyer login.' })
              return false
            }
            const admin: AdminUser = { id: data.user.id, name, email: data.user.email || id }
            saveAdminSession({ id: admin.id, name: admin.name, email: admin.email, provider: 'supabase', createdAt: new Date().toISOString() })
            set({ admin, isAuthenticated: true, isLoading: false, error: null })
            return true
          } catch (err) {
            set({ isLoading: false, error: err instanceof Error ? err.message : 'Invalid Admin ID or password.' })
            return false
          }
        }

        set({ isLoading: false, error: 'Invalid Admin ID or password.' })
        return false
      },

      logout: async () => {
        if (adminSupabase) {
          try {
            await adminSupabase.auth.signOut()
          } catch {
            // ignore sign-out errors
          }
        }
        clearAdminSession()
        set({ admin: null, isAuthenticated: false, error: null })
      },
    }),
    {
      name: 'freshfarm_admin_session',
      partialize: (state) => ({ admin: state.admin, isAuthenticated: state.isAuthenticated }),
      onRehydrateStorage: () => () => {
        if (typeof window === 'undefined') return
        setTimeout(() => {
          useAdminStore.setState({ hydrated: true })
        }, 0)
      },
    },
  ),
)
