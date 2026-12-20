'use client'

import Link from 'next/link'
import { BadgeCheck, Check, ChevronRight, Globe, LayoutDashboard, LogIn, LogOut, Pencil, Sprout } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import RoleAvatar from '@/components/common/RoleAvatar'
import { ROLE_LABELS, type AppRole, useUserStore } from '@/stores/useUserStore'
import { mergeProfile, useProfileStore } from '@/stores/useProfileStore'
import { useAuthStore } from '@/stores/auth-store'
import { useRouter } from 'next/navigation'

const ROLES: AppRole[] = ['farmer', 'buyer', 'admin']

const DASHBOARDS: Record<AppRole, string> = {
  farmer: '/farmer/dashboard',
  buyer: '/buyer/marketplace',
  admin: '/admin',
}

export default function ProfileDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const role = useUserStore((s) => s.role)
  const setRole = useUserStore((s) => s.setRole)
  const logout = useAuthStore((s) => s.logout)
  const authUser = useAuthStore((s) => s.user)
  const isAuth = useAuthStore((s) => s.isAuthenticated)
  const edits = useProfileStore((s) => s.edits[role])
  const profile = mergeProfile(role, edits)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl border-gray-100 bg-white p-0 text-gray-900">
        <DialogHeader className="border-b border-gray-100 p-5 pb-4">
          <DialogTitle className="text-base font-bold">Profile</DialogTitle>
        </DialogHeader>

        <div className="px-5 pb-5">
          {isAuth && authUser ? (
            <div className="flex items-center gap-3">
              <RoleAvatar role={role} size={56} />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-base font-bold text-gray-900">
                  {authUser.name}
                  <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                </p>
                <p className="truncate text-xs text-gray-500">{authUser.address || profile.place}</p>
                {authUser.phone ? (
                  <p className="truncate text-[11px] font-medium text-gray-400">{authUser.phone}</p>
                ) : null}
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <Sprout className="h-3 w-3" />
                  {authUser.role}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <RoleAvatar role={role} size={56} />
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-gray-900">Guest</p>
                <p className="truncate text-xs text-gray-500">Not signed in</p>
                <Link
                  href="/login"
                  onClick={() => onOpenChange(false)}
                  className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[10px] font-bold text-white"
                >
                  Log in
                </Link>
              </div>
            </div>
          )}

          <Link
            href="/profile"
            onClick={() => onOpenChange(false)}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#166534]"
          >
            <Pencil className="h-4 w-4" />
            Edit Profile
          </Link>

          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Switch role (demo)
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {ROLES.map((item) => {
                const active = item === role
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setRole(item)}
                    aria-pressed={active}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-emerald-300 hover:bg-emerald-50/50'
                    }`}
                  >
                    <RoleAvatar role={item} size={30} className="ring-1" />
                    <span className="flex items-center gap-0.5">
                      {ROLE_LABELS[item]}
                      {active && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-[10px] text-gray-400">
              Changes the view on this device only. Your login stays the same.
            </p>
          </div>

          <div className="mt-5 space-y-2">
            <Link
              href={DASHBOARDS[role]}
              onClick={() => onOpenChange(false)}
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm font-semibold text-gray-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <span className="flex items-center gap-2">
                <LayoutDashboard className="h-4 w-4 text-[#15803D]" />
                Open {ROLE_LABELS[role]} dashboard
              </span>
              <ChevronRight className="h-4 w-4 text-gray-400" />
            </Link>
            <Link
              href="/admin"
              onClick={() => onOpenChange(false)}
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm font-semibold text-gray-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <span className="flex items-center gap-2">
                <LayoutDashboard className="h-4 w-4 text-[#15803D]" />
                Open Admin dashboard
              </span>
              <ChevronRight className="h-4 w-4 text-gray-400" />
            </Link>
            <Link
              href="/language"
              onClick={() => onOpenChange(false)}
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm font-semibold text-gray-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <span className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#15803D]" />
                Change language
              </span>
              <ChevronRight className="h-4 w-4 text-gray-400" />
            </Link>
            <Link
              href="/login"
              onClick={() => onOpenChange(false)}
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm font-semibold text-gray-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <span className="flex items-center gap-2">
                <LogIn className="h-4 w-4 text-[#15803D]" />
                Log in / switch account
              </span>
              <ChevronRight className="h-4 w-4 text-gray-400" />
            </Link>
            <button
              type="button"
              onClick={async () => {
                onOpenChange(false)
                await logout()
                router.replace('/login')
              }}
              className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm font-semibold text-red-600 transition-colors hover:border-red-200 hover:bg-red-50"
            >
              <span className="flex items-center gap-2">
                <LogOut className="h-4 w-4" />
                Log out
              </span>
              <ChevronRight className="h-4 w-4 text-gray-400" />
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
