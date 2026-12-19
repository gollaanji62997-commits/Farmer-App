'use client'

import { useState } from 'react'
import type { AppRole } from '@/stores/useUserStore'
import { mergeProfile, useProfileStore } from '@/stores/useProfileStore'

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
  const edits = useProfileStore((s) => s.edits[role])
  const profile = mergeProfile(role, edits)
  // Remember which source failed, so a new saved photo is tried again.
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const failed = failedSrc === profile.avatar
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
        // Portraits can be data URLs or external images, so use a plain img.
        <img
          src={profile.avatar}
          alt={`${profile.name} profile photo`}
          width={size}
          height={size}
          loading="lazy"
          onError={() => setFailedSrc(profile.avatar)}
          className="h-full w-full object-cover"
        />
      )}
    </span>
  )
}
