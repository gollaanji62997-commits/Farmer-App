'use client'

import type { LucideIcon } from 'lucide-react'
import RoleAvatar from '@/components/common/RoleAvatar'
import type { AppRole } from '@/stores/useUserStore'

export type BottomTab = {
  key: string
  label: string
  icon?: LucideIcon
  avatarRole?: AppRole
  active?: boolean
  onClick: () => void
}

export default function BottomNav({
  tabs,
  center,
}: {
  tabs: BottomTab[]
  center?: { label: string; icon: LucideIcon; onClick: () => void }
}) {
  const left = center ? tabs.slice(0, 2) : tabs
  const right = center ? tabs.slice(2) : []

  const renderTab = (tab: BottomTab) => {
    const Icon = tab.icon
    return (
      <button
        key={tab.key}
        type="button"
        onClick={tab.onClick}
        aria-current={tab.active ? 'page' : undefined}
        className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition-colors ${
          tab.active ? 'text-[#15803D]' : 'text-gray-500 hover:text-gray-800'
        }`}
      >
        {tab.avatarRole ? (
          <RoleAvatar role={tab.avatarRole} size={22} className="ring-1" />
        ) : Icon ? (
          <Icon className={`h-[22px] w-[22px] ${tab.active ? 'stroke-[2.4]' : 'stroke-2'}`} />
        ) : null}
        <span className="max-w-full truncate">{tab.label}</span>
      </button>
    )
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-100 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(16,24,40,0.08)]">
      <div className="mx-auto flex w-full max-w-md items-end justify-around gap-1 px-2 pb-1.5 pt-2">
        {left.map(renderTab)}

        {center && (
          <button
            type="button"
            onClick={center.onClick}
            aria-label={center.label}
            className="group -mt-8 flex w-[74px] shrink-0 flex-col items-center gap-1"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[#15803D] text-white shadow-[0_8px_22px_-6px_rgba(21,128,61,0.7)] transition-transform group-active:scale-95">
              <center.icon className="h-6 w-6" />
            </span>
            <span className="whitespace-nowrap text-[10px] font-bold text-[#15803D]">{center.label}</span>
          </button>
        )}

        {right.map(renderTab)}
      </div>
    </nav>
  )
}
