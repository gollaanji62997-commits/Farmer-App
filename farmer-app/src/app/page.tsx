'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import FarmerView from '@/components/home/FarmerView'
import BuyerView from '@/components/home/BuyerView'
import { useAuthStore } from '@/stores/auth-store'
import { useUserStore } from '@/stores/useUserStore'
import { getHomePath } from '@/lib/auth-routes'
import AppSplash from '@/components/common/AppSplash'

export default function Home() {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const hydrated = useAuthStore((s) => s.hydrated)
  const initialized = useAuthStore((s) => s.initialized)
  const initializing = useAuthStore((s) => s.initializing)
  const initialize = useAuthStore((s) => s.initialize)
  const role = useUserStore((s) => s.role)

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    if (!hydrated || !initialized || initializing) return
    if (!isAuthenticated || !user) {
      router.replace('/login')
      return
    }
    if (user.role === 'ADMIN') {
      router.replace('/admin')
    }
  }, [hydrated, initialized, initializing, isAuthenticated, user, router])

  if (!hydrated || !initialized || initializing) {
    return <AppSplash message="Loading FreshFarm AI..." />
  }
  if (!isAuthenticated || !user) {
    return <AppSplash message="Redirecting to login..." />
  }
  if (user.role === 'ADMIN') {
    return <AppSplash message="Redirecting to command center..." />
  }

  const effectiveRole = user.role === 'BUYER' ? 'buyer' : role
  if (effectiveRole === 'buyer') return <BuyerView />
  return <FarmerView />
}
