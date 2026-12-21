'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import AppSplash from '@/components/common/AppSplash'
import {
  User,
  ChevronRight,
  CloudSun,
  Newspaper,
  Landmark,
  ScanLine,
  ShoppingBag,
  Users,
  Truck,
  MapPin,
  Sprout,
  Globe,
  LogOut,
} from 'lucide-react'

export default function ProfileMenuPage() {
  const router = useRouter()
  const { user, isAuthenticated, hydrated, initialized, initializing, initialize, logout } = useAuthStore()

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    if (!hydrated || !initialized || initializing) return
    if (!isAuthenticated || !user) {
      router.replace('/login')
      return
    }
    if (user.role === 'ADMIN') {
      router.replace('/admin')
    }
  }, [hydrated, initialized, initializing, isAuthenticated, user, router])

  if (!hydrated || !initialized || initializing) {
    return <AppSplash message="Loading FreshFarm AI..." />
  }
  if (!isAuthenticated || !user) {
    return <AppSplash message="Redirecting to login..." />
  }

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const [listingsCount, setListingsCount] = useState(0)
  const [followedCount, setFollowedCount] = useState(0)
  useEffect(() => {
    try {
      const raw = localStorage.getItem('freshfarm-listings')
      if (raw) setListingsCount(JSON.parse(raw).length)
    } catch {
      // Ignore.
    }
    try {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith('freshfarm-follow-'))
      setFollowedCount(keys.filter((k) => localStorage.getItem(k) === '1').length)
    } catch {
      // Ignore.
    }
  }, [])

  const Section = ({ title, items }: { title: string; items: { label: string; icon: any; href?: string; onClick?: () => void }[] }) => (
    <section className="rounded-3xl border border-emerald-100/80 bg-white p-3 shadow-sm">
      <h2 className="px-2 pb-2 text-xs font-extrabold uppercase tracking-wider text-gray-500">{title}</h2>
      <div className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon
          const content = (
            <div className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-emerald-50">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#15803D]">
                <Icon className="h-4 w-4" />
              </span>
              <span className="flex-1 text-sm font-semibold text-gray-900">{item.label}</span>
              <ChevronRight className="h-4 w-4 text-gray-400" />
            </div>
          )
          if (item.href) {
            return (
              <Link key={item.label} href={item.href}>
                {content}
              </Link>
            )
          }
          return (
            <button key={item.label} type="button" onClick={item.onClick} className="w-full text-left">
              {content}
            </button>
          )
        })}
      </div>
    </section>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ECFDF5] via-[#F7FEE7] to-[#FFFBEB] pb-24 text-gray-900">
      <header className="mx-auto w-full max-w-md px-4 pt-4">
        <div className="rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-xl font-extrabold text-[#15803D]">
              {initials || <User className="h-6 w-6" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-extrabold text-gray-900">{user.name}</p>
              <p className="text-[11px] font-medium text-gray-500">{user.email}</p>
            </div>
            <Link
              href="/profile/edit"
              className="shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-[#15803D]"
            >
              Edit Profile
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md space-y-4 px-4 pt-4">
        <section className="rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-extrabold text-gray-900">Farmer Profile / రైతు ప్రొఫైల్</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-[10px] font-bold text-gray-500">Name</p><p className="font-semibold text-gray-900">{user.name}</p></div>
            <div><p className="text-[10px] font-bold text-gray-500">Phone</p><p className="font-semibold text-gray-900">{user.phone || 'Not set'}</p></div>
            <div><p className="text-[10px] font-bold text-gray-500">Village</p><p className="font-semibold text-gray-900">{user.address || 'Madanapalle'}</p></div>
            <div><p className="text-[10px] font-bold text-gray-500">Email</p><p className="font-semibold text-gray-900 truncate">{user.email}</p></div>
            <div><p className="text-[10px] font-bold text-gray-500">Crop History</p><p className="font-semibold text-gray-900">Tomato, Onion, Chilli</p></div>
            <div><p className="text-[10px] font-bold text-gray-500">Followed Markets</p><p className="font-semibold text-gray-900">{followedCount}</p></div>
            <div><p className="text-[10px] font-bold text-gray-500">Listings Count</p><p className="font-semibold text-gray-900">{listingsCount}</p></div>
          </div>
        </section>
        <Section
          title="Quick Links"
          items={[
            { label: 'Weather', icon: CloudSun, href: '/farmer/weather' },
            { label: 'Market News', icon: Newspaper, href: '/mandi' },
            { label: 'Government Schemes', icon: Landmark, href: '/farmer/dashboard' },
          ]}
        />
        <Section
          title="My Services"
          items={[
            { label: 'Crop Doctor', icon: ScanLine, href: '/advisory' },
            { label: 'My Crop Listings', icon: ShoppingBag, href: '/farmer/crops' },
            { label: 'Village Pool Lots', icon: Users, href: '/' },
            { label: 'Shared Transport', icon: Truck, href: '/' },
          ]}
        />
        <Section
          title="My Account"
          items={[
            { label: 'Change Location', icon: MapPin, href: '/profile/edit' },
            { label: 'Manage Crops', icon: Sprout, href: '/advisory' },
            { label: 'Language Settings', icon: Globe, href: '/language' },
            {
              label: 'Logout',
              icon: LogOut,
              onClick: async () => {
                await logout()
                router.push('/login')
              },
            },
          ]}
        />
      </main>
    </div>
  )
}
