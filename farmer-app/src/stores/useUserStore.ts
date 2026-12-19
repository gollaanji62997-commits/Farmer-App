import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type AppRole = 'farmer' | 'buyer' | 'admin'

export type RoleProfile = {
  role: AppRole
  name: string
  place: string
  subtitle: string
  avatar: string
}

export const ROLE_PROFILES: Record<AppRole, RoleProfile> = {
  farmer: {
    role: 'farmer',
    name: 'Ramaiah',
    place: 'Madanapalle, AP',
    subtitle: 'Farmer',
    avatar: 'https://randomuser.me/api/portraits/men/32.jpg',
  },
  buyer: {
    role: 'buyer',
    name: 'Ramesh Kumar',
    place: 'Wholesale Trader, Madanapalle',
    subtitle: 'Buyer',
    avatar: 'https://randomuser.me/api/portraits/men/75.jpg',
  },
  admin: {
    role: 'admin',
    name: 'Prasad Rao',
    place: 'Super Admin',
    subtitle: 'Administrator',
    avatar: 'https://randomuser.me/api/portraits/men/45.jpg',
  },
}

export const ROLE_LABELS: Record<AppRole, string> = {
  farmer: 'Farmer',
  buyer: 'Buyer',
  admin: 'Admin',
}

interface UserStore {
  role: AppRole
  setRole: (role: AppRole) => void
}

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      role: 'farmer',
      setRole: (role: AppRole) => set({ role }),
    }),
    { name: 'freshfarm-role' },
  ),
)

export function useActiveProfile(): RoleProfile {
  const role = useUserStore((s) => s.role)
  return ROLE_PROFILES[role] ?? ROLE_PROFILES.farmer
}
