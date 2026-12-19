'use client'

import { useEffect, useState } from 'react'
import { Sprout } from 'lucide-react'
import FarmerView from '@/components/home/FarmerView'
import BuyerView from '@/components/home/BuyerView'
import AdminView from '@/components/home/AdminView'
import { useUserStore } from '@/stores/useUserStore'

export default function Home() {
  const role = useUserStore((s) => s.role)
  // The role lives in localStorage. Wait for the browser before picking a view.
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2F7F4]">
        <div className="flex items-center gap-2 text-gray-400">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#15803D] text-white">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="text-sm font-bold tracking-tight">FreshFarm AI</span>
        </div>
      </div>
    )
  }

  if (role === 'buyer') return <BuyerView />
  if (role === 'admin') return <AdminView />
  return <FarmerView />
}
