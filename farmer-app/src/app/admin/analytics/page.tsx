'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, ShoppingBag, DollarSign, TrendingUp } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

interface RealStats {
  totalRevenue: number
  totalOrders: number
  activeUsers: number
  avgOrderValue: number
  farmers: number
  buyers: number
}

const EMPTY: RealStats = {
  totalRevenue: 0,
  totalOrders: 0,
  activeUsers: 0,
  avgOrderValue: 0,
  farmers: 0,
  buyers: 0,
}

export default function AdminAnalyticsPage() {
  const [stats, setStats] = useState<RealStats>(EMPTY)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!isSupabaseConfigured) {
        if (!cancelled) setLoading(false)
        return
      }
      try {
        const [ordersRes, profilesRes] = await Promise.all([
          supabase.from('orders').select('total_price,total_amount'),
          supabase.from('profiles').select('id, role'),
        ])

        const orders = (ordersRes.data ?? []) as Array<{ total_price?: number | null; total_amount?: number | null }>
        const profiles = (profilesRes.data ?? []) as Array<{ id: string; role?: string | null }>

        const totalRevenue = orders.reduce((sum, o) => {
          const v = o.total_price ?? o.total_amount ?? 0
          return sum + (Number.isFinite(Number(v)) ? Number(v) : 0)
        }, 0)
        const totalOrders = orders.length
        const activeUsers = profiles.length
        const farmers = profiles.filter((p) => String(p.role ?? '').toLowerCase() === 'farmer').length
        const buyers = profiles.filter((p) => String(p.role ?? '').toLowerCase() === 'buyer').length
        const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0

        if (!cancelled) {
          setStats({ totalRevenue, totalOrders, activeUsers, avgOrderValue, farmers, buyers })
        }
      } catch {
        if (!cancelled) setStats(EMPTY)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const platformStats = [
    { title: 'Total Revenue', value: formatCurrency(stats.totalRevenue), icon: DollarSign },
    { title: 'Total Orders', value: String(stats.totalOrders), icon: ShoppingBag },
    { title: 'Active Users', value: String(stats.activeUsers), icon: Users },
    { title: 'Avg Order Value', value: formatCurrency(stats.avgOrderValue), icon: TrendingUp },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Platform Analytics</h1>
        <p className="text-muted-foreground">Comprehensive insights and metrics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {platformStats.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold">{loading ? '…' : stat.value}</p>
                </div>
                <stat.icon className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Users by role</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Farmers: {stats.farmers} · Buyers: {stats.buyers} · Total: {stats.activeUsers}
          </p>
          {stats.activeUsers === 0 && !loading && (
            <p className="text-sm text-gray-500 mt-2">No data yet. Counts will appear as users sign up.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
