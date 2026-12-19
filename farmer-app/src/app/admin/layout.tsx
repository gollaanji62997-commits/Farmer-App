'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/stores/auth-store'
import { AuthLoadingScreen, AuthErrorScreen, AccessDeniedScreen, ProfileWarningBanner } from '@/components/auth/AuthGuardScreens'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { 
  Shield, 
  LayoutDashboard, 
  Users, 
  Package, 
  ShoppingBag, 
  BarChart3,
  Settings,
  LogOut,
  Bell
} from 'lucide-react'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { user, isAuthenticated, hydrated, initialized, initializing, authError, profileWarning, logout, initialize } = useAuthStore()

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    if (!hydrated || !initialized || initializing || authError) return
    if (!isAuthenticated || !user) {
      router.replace('/login')
    }
  }, [hydrated, initialized, initializing, authError, isAuthenticated, user, router])

  if (!hydrated || !initialized || initializing) {
    return <AuthLoadingScreen message="Loading admin dashboard..." />
  }

  if (authError) {
    return <AuthErrorScreen message={authError} onRetry={() => initialize(true)} />
  }

  if (!isAuthenticated || !user) {
    return <AuthLoadingScreen message="Redirecting to login..." />
  }

  if (user.role !== 'ADMIN') {
    return <AccessDeniedScreen requiredRole="ADMIN" />
  }

  const navigation = [
    { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Users', href: '/admin/users', icon: Users },
    { name: 'Products', href: '/admin/products', icon: Package },
    { name: 'Orders', href: '/admin/orders', icon: ShoppingBag },
    { name: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
    { name: 'Settings', href: '/admin/settings', icon: Settings },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/admin/dashboard" className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-indigo-600" />
              <span className="text-xl font-bold">Admin Panel</span>
            </Link>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </Button>
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback className="bg-indigo-100 text-indigo-700">
                    {user.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">Admin</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={logout}>
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>
      <div className="flex">
        <aside className="w-64 bg-white border-r min-h-[calc(100vh-4rem)]">
          <nav className="p-4 space-y-1">
            {(Array.isArray(navigation) ? navigation : []).map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 px-3 py-2 rounded-md text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="flex-1 p-6 lg:p-8">
          {profileWarning && <ProfileWarningBanner message={profileWarning} onRetry={() => initialize(true)} />}
          {children}
        </main>
      </div>
    </div>
  )
}
