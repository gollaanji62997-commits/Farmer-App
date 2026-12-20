'use client'

import { Sprout } from 'lucide-react'
import { useLanguageStore } from '@/stores/useLanguageStore'

export default function AppSplash({ message }: { message?: string }) {
  const t = useLanguageStore((s) => s.t)
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#ECFDF5] via-[#F7FEE7] to-[#FFFBEB] p-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#15803D] to-[#0D9488] text-white shadow-lg shadow-emerald-900/20">
          <Sprout className="h-8 w-8" />
        </div>
        <div>
          <p className="text-xl font-extrabold tracking-tight text-gray-900">FreshFarm AI</p>
          <p className="mt-1 text-sm font-medium text-gray-500">{message || t('loading')}</p>
        </div>
        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-emerald-100">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-[#15803D] to-[#D97706]" />
        </div>
      </div>
    </div>
  )
}
