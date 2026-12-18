import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { User, UserRole } from '@/types'
import { supabase } from '@/lib/supabase'
import { resetCartOnLogout, switchCartUser } from '@/stores/cart-store'

interface AuthStore {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  hydrated: boolean
  login: (email: string, password: string) => Promise<boolean>
  register: (email: string, password: string, name: string, role: UserRole, phone?: string, village?: string) => Promise<boolean>
  logout: () => Promise<void>
  updateProfile: (updates: Partial<User>) => void
  initialize: () => Promise<void>
}

interface ProfileRow {
  id: string
  full_name?: string | null
  role?: string | null
  phone?: string | null
  village?: string | null
  created_at?: string | null
}

async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, phone, village, created_at')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.error('Profile fetch error:', error)
    return null
  }
  return (data as ProfileRow | null) ?? null
}

function buildUser(authUser: { id: string; email?: string | null; user_metadata?: Record<string, unknown> | null; created_at?: string }, profile: ProfileRow | null, fallbackEmail: string): User {
  const rawRole = String(profile?.role ?? 'buyer').toUpperCase()
  const role: UserRole = rawRole === 'ADMIN' || rawRole === 'FARMER' ? rawRole : 'BUYER'
  return {
    id: authUser.id,
    email: authUser.email || fallbackEmail,
    name: profile?.full_name || fallbackEmail.split('@')[0],
    role,
    phone: profile?.phone || undefined,
    address: profile?.village || undefined,
    createdAt: authUser.created_at ? new Date(authUser.created_at) : new Date(),
    updatedAt: new Date(),
  }
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      hydrated: false,

      login: async (email: string, password: string) => {
        set({ isLoading: true })
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          })

          if (error || !data.user) {
            if (error) console.error('Supabase login error:', error)
            set({ isLoading: false })
            return false
          }

          const profile = await fetchProfile(data.user.id)
          const user = buildUser(data.user, profile, email)

          set({ user, isAuthenticated: true, isLoading: false })
          switchCartUser(user.id)
          return true
        } catch (err) {
          console.error('Login error:', err)
          set({ isLoading: false })
          return false
        }
      },

      register: async (email: string, password: string, name: string, role: UserRole, phone?: string, village?: string) => {
        set({ isLoading: true })
        try {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
          })

          if (error || !data.user) {
            if (error) console.error('Supabase signup error:', error)
            set({ isLoading: false })
            return false
          }

          // Self-registration is only for farmers and buyers. Admin roles are
          // assigned in the database.
          const dbRole = role === 'FARMER' ? 'farmer' : 'buyer'

          const { error: profileError } = await supabase
            .from('profiles')
            .upsert([
              {
                id: data.user.id,
                full_name: name,
                phone: phone || '',
                village: village || '',
                role: dbRole,
              },
            ])

          if (profileError) {
            console.error('Profile upsert error:', profileError)
          }

          if (!data.session) {
            // Email confirmation is required before the user has a session.
            set({ isLoading: false })
            return false
          }

          const user: User = {
            id: data.user.id,
            email: data.user.email || email,
            name,
            role: dbRole === 'farmer' ? 'FARMER' : 'BUYER',
            phone,
            address: village || undefined,
            createdAt: new Date(data.user.created_at),
            updatedAt: new Date(),
          }

          set({ user, isAuthenticated: true, isLoading: false })
          switchCartUser(user.id)
          return true
        } catch (err) {
          console.error('Register error:', err)
          set({ isLoading: false })
          return false
        }
      },

      logout: async () => {
        try {
          const { error } = await supabase.auth.signOut()
          if (error) {
            console.error('Supabase signOut error:', error)
          }
        } catch (err) {
          console.error('Supabase signOut error:', err)
        }
        set({ user: null, isAuthenticated: false })
        resetCartOnLogout()
      },

      updateProfile: (updates: Partial<User>) => {
        const { user } = get()
        if (user) {
          set({ user: { ...user, ...updates, updatedAt: new Date() } })
        }
      },

      initialize: async () => {
        try {
          const { data, error } = await supabase.auth.getUser()
          if (error) {
            console.error('Auth getUser error:', error)
          }
          if (!data.user) {
            set({ user: null, isAuthenticated: false })
            return
          }
          const profile = await fetchProfile(data.user.id)
          const user = buildUser(data.user, profile, data.user.email || '')
          set({ user, isAuthenticated: true })
          switchCartUser(user.id)
        } catch (err) {
          console.error('Auth initialize error:', err)
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ hydrated: true })
      },
    },
  ),
)
