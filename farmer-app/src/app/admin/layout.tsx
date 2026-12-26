'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAdminStore } from '@/stores/admin-store'
import { supabase } from '@/lib/supabase'
import AppSplash from '@/components/common/AppSplash'
import NotificationBell from '@/components/common/NotificationBell'
import { Toaster } from '@/components/ui/toaster'
import {
  Shield,
  LayoutDashboard,
  Users,
  Package,
  ShoppingBag,
  BarChart3,
  Settings,
  LogOut,
  Gavel,
  Truck,
  MapPin,
  AlertTriangle,
  Download,
} from 'lucide-react'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { admin, isAuthenticated, hydrated, isLoading, logout } = useAdminStore()
  const [sessionOk, setSessionOk] = useState<boolean | null>(null)

  useEffect(() => {
    let active = true
    const check = async () => {
      try {
        const session = localStorage.getItem('ff_admin_session') === 'true'
        const email = (localStorage.getItem('ff_admin_email') || '').toLowerCase().trim()
        if (!session || !email) {
          try {
            localStorage.removeItem('ff_admin_session')
            localStorage.removeItem('ff_admin_email')
          } catch {
            // ignore
          }
          if (active) setSessionOk(false)
          return
        }
        // Verify role === 'admin' from public.profiles after login.
        let isAdmin = email === 'anji62997+admin@gmail.com'
        try {
          const { data: { user } } = await supabase.auth.getUser()
          if (user) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('role')
              .eq('id', user.id)
              .maybeSingle()
            const role = String((profile as { role?: string } | null)?.role ?? '').toLowerCase()
            if (role === 'admin') isAdmin = true
          }
        } catch {
          // keep fallback decision
        }
        if (!isAdmin) {
          try {
            localStorage.removeItem('ff_admin_session')
            localStorage.removeItem('ff_admin_email')
          } catch {
            // ignore
          }
          if (active) setSessionOk(false)
          return
        }
        if (active) setSessionOk(true)
      } catch {
        if (active) setSessionOk(false)
      }
    }
    check()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (pathname === '/admin/login') return
    if (sessionOk === false) {
      router.replace('/admin/login')
    }
  }, [sessionOk, router, pathname])

  if (pathname === '/admin/login') {
    return <>{children}</>
  }

  // The /admin Command Center handles its own RBAC gate and 403 screen.
  if (pathname === '/admin') {
    return (
      <>
        {children}
        <Toaster />
      </>
    )
  }

  if (sessionOk === null) {
    return <AppSplash message="Loading admin portal..." />
  }
  if (!sessionOk) {
    return <AppSplash message="Redirecting to admin login..." />
  }

  const navigation = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { name: 'Users', href: '/admin/users', icon: Users },
    { name: 'Harvest Lots', href: '/admin/lots', icon: Package },
    { name: 'Live Bids', href: '/admin/bids', icon: Gavel },
    { name: 'Orders', href: '/admin/orders', icon: ShoppingBag },
    { name: 'Logistics', href: '/admin/logistics', icon: Truck },
    { name: 'Mandi Rates', href: '/admin/mandi', icon: MapPin },
    { name: 'Disputes', href: '/admin/disputes', icon: AlertTriangle },
    { name: 'Reports', href: '/admin/reports', icon: Download },
    { name: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
    { name: 'Settings', href: '/admin/settings', icon: Settings },
  ]

  return (
    <div className="min-h-screen bg-[#F5F3FF]">
      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C3AED] text-white shadow-sm">
              <Shield className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight text-gray-900">FreshFarm AI</span>
            <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#7C3AED]">
              Admin Portal
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <NotificationBell role="admin" href="/admin/orders" />
            <div className="flex items-center gap-3 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7C3AED] text-xs font-bold text-white">
                {(admin?.name || 'Admin').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
              </span>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-gray-900">{admin?.name || 'Admin'}</p>
                <p className="text-[11px] text-gray-500">{admin?.email || 'admin'}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                try { localStorage.removeItem('ff_admin_session') } catch {}
                logout()
                router.replace('/admin/login')
              }}
              disabled={isLoading}
              className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
              aria-label="Log out"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden w-64 shrink-0 border-r border-gray-100 bg-white p-4 lg:block">
          <nav className="space-y-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-purple-50 hover:text-[#7C3AED]"
              >
                <item.icon className="h-5 w-5 text-[#7C3AED]" />
                {item.name}
              </Link>
            ))}
          </nav>
          <div className="mt-6 rounded-2xl border border-purple-100 bg-purple-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7C3AED]">Admin Portal</p>
            <p className="mt-1 text-xs text-gray-500">Separate session from the Farmer/Buyer app.</p>
          </div>
        </aside>
        <main className="min-h-[calc(100vh-4rem)] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
