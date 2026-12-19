'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { AlertTriangle, Loader2, RefreshCw, ShieldAlert, LogIn, LayoutDashboard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth-store'
import { getDashboardPath, getRoleLabel } from '@/lib/auth-routes'
import type { UserRole } from '@/types'

/** Visible loading state used while auth/profile is loading or redirecting. */
export function AuthLoadingScreen({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-farmer-600" />
        <p className="text-sm font-medium text-gray-700">{message}</p>
      </div>
    </div>
  )
}

/** Error banner shown when the session check fails. Includes a Retry button. */
export function AuthErrorScreen({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void | Promise<void>
}) {
  const logout = useAuthStore((s) => s.logout)
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="rounded-full bg-red-100 p-2 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <h1 className="text-lg font-semibold text-gray-900">Could not load your account</h1>
            <p className="mt-1 text-sm text-gray-600">{message}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="button" onClick={() => void onRetry()} className="bg-farmer-700 hover:bg-farmer-800 text-white">
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  await logout()
                  window.location.href = '/login'
                }}
              >
                <LogIn className="h-4 w-4 mr-2" />
                Go to login
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Shown when a signed-in user opens a dashboard for a different role. */
export function AccessDeniedScreen({
  requiredRole,
  title = 'Access denied',
}: {
  requiredRole: UserRole
  title?: string
}) {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const homePath = user?.role ? getDashboardPath(user.role) : '/login'
  const hasHome = Boolean(user?.role && homePath !== '/login')

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-6 shadow-sm text-center">
        <span className="inline-flex rounded-full bg-amber-100 p-3 text-amber-600">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h1 className="mt-3 text-xl font-semibold text-gray-900">{title}</h1>
        <p className="mt-2 text-sm text-gray-600">
          This area is only for {getRoleLabel(requiredRole)} accounts.
          {user?.role ? ` You are signed in as ${getRoleLabel(user.role)}.` : ' Your account role is missing.'}
        </p>
        <div className="mt-5 flex flex-col sm:flex-row gap-2 justify-center">
          {hasHome && (
            <Button
              type="button"
              className="bg-farmer-700 hover:bg-farmer-800 text-white"
              onClick={() => router.replace(homePath)}
            >
              <LayoutDashboard className="h-4 w-4 mr-2" />
              Go to my dashboard
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              await logout()
              router.replace('/login')
            }}
          >
            <LogIn className="h-4 w-4 mr-2" />
            Log in with another account
          </Button>
        </div>
        <div className="mt-4">
          <Link href="/login" className="text-sm text-farmer-600 hover:underline">
            Back to login
          </Link>
        </div>
      </div>
    </div>
  )
}

/** Non-blocking warning when profile load/save fell back to a local profile. */
export function ProfileWarningBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void | Promise<void>
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
        <span>{message}</span>
      </div>
      <Button type="button" size="sm" variant="outline" onClick={() => void onRetry()} className="border-amber-300 bg-white">
        <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
        Retry
      </Button>
    </div>
  )
}
