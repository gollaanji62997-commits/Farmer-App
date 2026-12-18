'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/stores/auth-store'
import { useCartStore } from '@/stores/cart-store'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import NotificationBell from '@/components/common/NotificationBell'
import { 
  Sprout, 
  ShoppingCart, 
  Home, 
  Package, 
  Clock, 
  Star, 
  LogOut,
  Menu,
  X
} from 'lucide-react'
import { useState } from 'react'

export default function BuyerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { user, isAuthenticated, logout } = useAuthStore()
  const { items } = useCartStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
    }
  }, [isAuthenticated, router])

  if (!isAuthenticated || !user) {
    return null
  }

  const navigation = [
    { name: 'Marketplace', href: '/buyer/marketplace', icon: Home },
    { name: 'My Orders', href: '/buyer/orders', icon: Package },
    { name: 'Order History', href: '/buyer/history', icon: Clock },
    { name: 'My Reviews', href: '/buyer/reviews', icon: Star },
  ]

  const totalItems = (Array.isArray(items) ? items : []).reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-md hover:bg-gray-100"
              >
                {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <Link href="/buyer/marketplace" className="flex items-center gap-2">
                <Sprout className="h-6 w-6 text-farmer-600" />
                <span className="text-xl font-bold text-farmer-800">FreshFarm</span>
              </Link>
            </div>

            <div className="flex items-center gap-4">
              <NotificationBell role="buyer" userId={user.id} href="/buyer/orders" />
              <Button variant="ghost" size="icon" className="relative" onClick={() => router.push('/buyer/cart')}>
                <ShoppingCart className="h-5 w-5" />
                {totalItems > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs">
                    {totalItems}
                  </Badge>
                )}
              </Button>
              
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback className="bg-farmer-100 text-farmer-700">
                    {user.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">Buyer</p>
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
        {/* Sidebar */}
        <aside className={sidebarOpen ? 'w-64 bg-white border-r min-h-[calc(100vh-4rem)] fixed lg:relative z-30' : 'hidden lg:block w-64 bg-white border-r min-h-[calc(100vh-4rem)]'}>          
          <nav className="p-4 space-y-1">
            {(Array.isArray(navigation) ? navigation : []).map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 px-3 py-2 rounded-md text-gray-700 hover:bg-farmer-50 hover:text-farmer-700 transition-colors"
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
