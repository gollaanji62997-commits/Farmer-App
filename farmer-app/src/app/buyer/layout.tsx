'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/stores/auth-store'
import { AuthLoadingScreen, AuthErrorScreen, AccessDeniedScreen, ProfileWarningBanner } from '@/components/auth/AuthGuardScreens'
import { switchCartUser, useCartStore } from '@/stores/cart-store'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import NotificationBell from '@/components/common/NotificationBell'
import { Toaster } from '@/components/ui/toaster'
import {
  Sprout,
  ShoppingCart,
  Home,
  Package,
  Clock,
  Star,
  LogOut,
  Menu,
  X,
} from 'lucide-react'

export default function BuyerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { items } = useCartStore()
  const isBuyerHome = pathname === '/buyer'
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [ffUser, setFfUser] = useState<{ id?: string; name: string; phone?: string; email?: string; role: string } | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ff_user')
      if (raw) setFfUser(JSON.parse(raw))
    } catch {
      setFfUser(null)
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    if (!ffUser) {
      router.replace('/login')
    }
  }, [ready, ffUser, router])

  const user = ffUser ? { id: ffUser.id || ffUser.phone || ffUser.email || ffUser.name, name: ffUser.name, role: 'BUYER' as const } : null

  useEffect(() => {
    switchCartUser(user?.id ?? null)
  }, [user?.id])

  useEffect(() => {
    if (!sidebarOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sidebarOpen])

  if (!ready) {
    return <AuthLoadingScreen message="Loading marketplace..." />
  }

  if (!ffUser || !user) {
    return <AuthLoadingScreen message="Redirecting to login..." />
  }

  const navigation = [
    { name: 'Marketplace', href: '/buyer/marketplace', icon: Home },
    { name: 'My Orders', href: '/buyer/orders', icon: Package },
    { name: 'Order History', href: '/buyer/history', icon: Clock },
    { name: 'My Reviews', href: '/buyer/reviews', icon: Star },
  ]

  const totalItems = (Array.isArray(items) ? items : []).reduce((sum, item) => sum + item.quantity, 0)

  if (isBuyerHome) {
    return (
      <>
        {children}
        <Toaster />
      </>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 gap-2">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2.5 -ml-1 rounded-xl hover:bg-gray-100 shrink-0"
                aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
              >
                {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <Link href="/buyer/marketplace" className="flex items-center gap-2 min-w-0">
                <Sprout className="h-6 w-6 text-farmer-600 shrink-0" />
                <span className="text-lg sm:text-xl font-bold text-farmer-800 truncate">FreshFarm</span>
              </Link>
            </div>

            <div className="flex items-center gap-1 sm:gap-3 shrink-0">
              <NotificationBell role="buyer" userId={user.id} href="/buyer/orders" />
              <Button
                variant="ghost"
                size="icon"
                className="relative h-10 w-10"
                onClick={() => router.push('/buyer/cart')}
                aria-label="Cart"
              >
                <ShoppingCart className="h-5 w-5" />
                {totalItems > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs">
                    {totalItems}
                  </Badge>
                )}
              </Button>

              <div className="hidden sm:flex items-center gap-3">
                <Avatar>
                  <AvatarFallback className="bg-farmer-100 text-farmer-700">
                    {user.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:block">
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">Buyer</p>
                </div>
              </div>

              <Button variant="ghost" size="icon" className="h-10 w-10" onClick={() => { try { localStorage.removeItem('ff_user') } catch {} router.replace('/login') }} aria-label="Logout">
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 top-16 bg-black/40 z-20 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen
              ? 'fixed top-16 left-0 bottom-0 w-64 z-30 translate-x-0'
              : 'hidden lg:block lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] w-64'
          } bg-white border-r overflow-y-auto shrink-0`}
        >
          <nav className="p-3 sm:p-4 space-y-1">
            {(Array.isArray(navigation) ? navigation : []).map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 px-3 py-3 rounded-lg text-gray-700 hover:bg-farmer-50 hover:text-farmer-700 transition-colors text-sm font-medium"
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {item.name}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
      <Toaster />
    </div>
  )
}
