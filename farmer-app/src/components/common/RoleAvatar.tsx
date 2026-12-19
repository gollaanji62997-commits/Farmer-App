'use client'

import { useState } from 'react'
import type { AppRole } from '@/stores/useUserStore'
import { ROLE_PROFILES } from '@/stores/useUserStore'

const TONE: Record<AppRole, string> = {
  farmer: 'bg-emerald-100 text-emerald-800',
  buyer: 'bg-amber-100 text-amber-800',
  admin: 'bg-slate-200 text-slate-800',
}

export default function RoleAvatar({
  role,
  size = 40,
  className = '',
}: {
  role: AppRole
  size?: number
  className?: string
}) {
  const profile = ROLE_PROFILES[role]
  const [failed, setFailed] = useState(false)
  const initials = profile.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <span
      className={`relative inline-flex shrink-0 overflow-hidden rounded-full ring-2 ring-white shadow-sm ${TONE[role]} ${className}`}
      style={{ width: size, height: size }}
    >
      {failed ? (
        <span className="flex h-full w-full items-center justify-center text-xs font-bold">{initials}</span>
      ) : (
        // External portrait, so use a plain img instead of next/image.
        <img
          src={profile.avatar}
          alt={`${profile.name} profile photo`}
          width={size}
          height={size}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </span>
  )
}
