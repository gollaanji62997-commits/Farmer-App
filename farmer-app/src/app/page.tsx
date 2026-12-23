'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import FarmerView from '@/components/home/FarmerView'
import BuyerView from '@/components/home/BuyerView'

type FfUser = { name: string; phone: string; role: 'farmer' | 'buyer' }

export default function Home() {
  const router = useRouter()
  const [user, setUser] = useState<FfUser | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ff_user')
      if (raw) setUser(JSON.parse(raw) as FfUser)
    } catch {
      setUser(null)
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    if (!user) {
      router.replace('/login')
      return
    }
    if (user.role === 'buyer') {
      router.replace('/buyer')
    }
  }, [ready, user, router])

  if (!ready) {
    return <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center">Loading...</div>
  }
  if (!user) {
    return <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center">Redirecting to login...</div>
  }
  if (user.role === 'buyer') {
    return <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center">Redirecting...</div>
  }
  return <FarmerView />
}