'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAdminStore } from '@/stores/admin-store'
import AppSplash from '@/components/common/AppSplash'
import {
  Shield,
  LayoutDashboard,
  Users,
  Package,
  ShoppingBag,
  BarChart3,
  Settings,
  LogOut,
  Bell,
  Gavel,
  Truck,
  MapPin,
  AlertTriangle,
  Download,
} from 'lucide-react'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { admin, isAuthenticated, hydrated, isLoading, logout } = useAdminStore()

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace('/admin/login')
    }
  }, [hydrated, isAuthenticated, router])

  if (!hydrated) {
    return <AppSplash message="Loading admin portal..." />
  }
  if (!isAuthenticated || !admin) {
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
    <div className="min-h-screen bg-gradient-to-br from-[#022c22] via-[#064e3b] to-[#0b1220]">
      <header className="sticky top-0 z-40 border-b border-amber-400/15 bg-[#022c22]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-[#022c22] shadow-lg shadow-amber-900/30">
              <Shield className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight text-white">FreshFarm AI</span>
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-300">
              Command Center
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="relative rounded-full p-2 text-emerald-200/70 transition hover:bg-white/5 hover:text-white"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
            </button>
            <div className="flex items-center gap-3 rounded-full border border-amber-400/20 bg-white/5 px-3 py-1.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-xs font-bold text-[#022c22]">
                {admin.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
              </span>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-white">{admin.name}</p>
                <p className="text-[11px] text-emerald-200/60">{admin.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                logout()
                router.replace('/admin/login')
              }}
              disabled={isLoading}
              className="rounded-full p-2 text-emerald-200/70 transition hover:bg-white/5 hover:text-white"
              aria-label="Log out"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden w-64 shrink-0 border-r border-amber-400/10 p-4 lg:block">
          <nav className="space-y-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-emerald-100/80 transition hover:bg-white/5 hover:text-white"
              >
                <item.icon className="h-5 w-5 text-amber-300" />
                {item.name}
              </Link>
            ))}
          </nav>
          <div className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-500/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">Admin Portal</p>
            <p className="mt-1 text-xs text-emerald-200/70">Separate session from the Farmer/Buyer app.</p>
          </div>
        </aside>
        <main className="min-h-[calc(100vh-4rem)] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
