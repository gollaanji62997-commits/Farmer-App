import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { User, UserRole } from '@/types'
import { supabase } from '@/lib/supabase'
import { resetCartOnLogout, switchCartUser } from '@/stores/cart-store'

const MOCK_USERS_STORAGE_KEY = 'freshfarm_mock_users_v1'
function loadMockUsers(): Record<string, User & { password: string }> {
  if (typeof window === 'undefined') return mockUsers
  try {
    const raw = window.localStorage.getItem(MOCK_USERS_STORAGE_KEY)
    if (!raw) return mockUsers
    const parsed = JSON.parse(raw)
    return { ...mockUsers, ...parsed }
  } catch {
    return mockUsers
  }
}
function saveMockUser(email: string, entry: User & { password: string }) {
  mockUsers[email] = entry
  if (typeof window === 'undefined') return
  try {
    const raw = window.localStorage.getItem(MOCK_USERS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    parsed[email] = entry
    window.localStorage.setItem(MOCK_USERS_STORAGE_KEY, JSON.stringify(parsed))
  } catch {}
}
interface AuthStore {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<boolean>
  register: (email: string, password: string, name: string, role: UserRole, phone?: string, village?: string) => Promise<boolean>
  logout: () => Promise<void>
  updateProfile: (updates: Partial<User>) => void
  setRole: (role: UserRole) => void
}

// Mock user database for demo (fallback when Supabase is unavailable)
const mockUsers: Record<string, User & { password: string }> = {
  'farmer@demo.com': {
    id: 'farmer-1',
    email: 'farmer@demo.com',
    name: 'Ramesh Kumar',
    role: 'FARMER',
    avatar: '/avatars/farmer.jpg',
    phone: '+91 98765 43210',
    address: '123 Farm Road, Rural County',
    password: 'demo123',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
  'buyer@demo.com': {
    id: 'buyer-1',
    email: 'buyer@demo.com',
    name: 'Sarah Buyer',
    role: 'BUYER',
    avatar: '/avatars/buyer.jpg',
    phone: '+91 98765 43211',
    address: '456 City Street, Metro City',
    password: 'demo123',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  },
  'admin@demo.com': {
    id: 'admin-1',
    email: 'admin@demo.com',
    name: 'Admin User',
    role: 'ADMIN',
    avatar: '/avatars/admin.jpg',
    phone: '+91 98765 43212',
    address: '789 Admin Blvd, Tech City',
    password: 'admin123',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (email: string, password: string) => {
        set({ isLoading: true })
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          })

          if (error || !data.user) {
            // Fallback to mock users for demo
            const mockUser = loadMockUsers()[email]
            if (mockUser && mockUser.password === password) {
              const { password: _, ...userWithoutPassword } = mockUser
              set({ user: userWithoutPassword, isAuthenticated: true, isLoading: false })
              switchCartUser(userWithoutPassword.id)
              return true
            }
            set({ isLoading: false })
            return false
          }

          // Fetch profile from profiles table
                      const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('full_name, role, phone, village')
              .eq('id', data.user.id)
              .maybeSingle()

          if (profileError) {
            console.error('Profile fetch error:', profileError)
          }

          const rawRole = profile?.role || data.user.user_metadata?.role || 'BUYER'
          const user: User = {
            id: data.user.id,
            email: data.user.email || email,
            name: profile?.full_name || data.user.user_metadata?.full_name || email.split('@')[0],
            role: String(rawRole).toUpperCase() as UserRole,
            phone: profile?.phone || data.user.user_metadata?.phone,
            address: profile?.village || undefined,
            createdAt: new Date(data.user.created_at),
            updatedAt: new Date(),
          }

          set({ user, isAuthenticated: true, isLoading: false })
          switchCartUser(user.id)
          return true
        } catch (err) {
          console.error('Login error:', err)
          // Fallback to mock users if Supabase is unreachable
          const mockUser = loadMockUsers()[email]
          if (mockUser && mockUser.password === password) {
            const { password: _, ...userWithoutPassword } = mockUser
            set({ user: userWithoutPassword, isAuthenticated: true, isLoading: false })
            switchCartUser(userWithoutPassword.id)
            return true
          }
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

          if (error) {
            console.error('Supabase signup error:', error)
            // Fallback to mock registration
            if (loadMockUsers()[email]) {
              set({ isLoading: false })
              return false
            }
            const newUser: User = {
              id: Math.random().toString(36).substring(7),
              email, name, role, phone,
              createdAt: new Date(), updatedAt: new Date(),
            }
            saveMockUser(email, { ...newUser, password })
            set({ user: newUser, isAuthenticated: true, isLoading: false })
            return true
          }

          if (data.user) {
            const normalizedRole = String(role).toLowerCase() as UserRole
            const { error: profileError } = await supabase
              .from('profiles')
              .insert([
                {
                  id: data.user.id,
                  full_name: name,
                  phone: phone || '',
                  village: village || '',
                  role: normalizedRole,
                },
              ])

            if (profileError) {
              console.error('Profile insert error:', profileError)
            }

            const user: User = {
              id: data.user.id,
              email: data.user.email || email,
              name,
              role,
              phone,
              address: village || undefined,
              createdAt: new Date(data.user.created_at),
              updatedAt: new Date(),
            }

            set({ user, isAuthenticated: true, isLoading: false })
            return true
          }

          set({ isLoading: false })
          return false
        } catch (err) {
          console.error('Register error:', err)
          // Fallback to mock registration
          if (loadMockUsers()[email]) {
            set({ isLoading: false })
            return false
          }
          const newUser: User = {
            id: Math.random().toString(36).substring(7),
            email, name, role, phone,
            createdAt: new Date(), updatedAt: new Date(),
          }
          saveMockUser(email, { ...newUser, password })
          set({ user: newUser, isAuthenticated: true, isLoading: false })
          return true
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

      setRole: (role: UserRole) => {
        const { user } = get()
        if (user) {
          set({ user: { ...user, role, updatedAt: new Date() } })
        }
      },
    }),
    {
      name: 'auth-storage',
    }
  )
)
