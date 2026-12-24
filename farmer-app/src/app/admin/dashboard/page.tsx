'use client'

import { useEffect, useMemo, useState } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Users, Package, ShoppingBag, DollarSign, AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { fetchAllOrders, type RemoteOrder } from '@/lib/orders'

export default function AdminDashboard() {
  const t = useI18nStore((s) => s.t)
  const [orders, setOrders] = useState<RemoteOrder[]>([])
  const [userCount, setUserCount] = useState(0)
  const [cropCount, setCropCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const [profilesRes, cropsRes, orderList] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact', head: true }),
          supabase.from('crops').select('id', { count: 'exact', head: true }),
          fetchAllOrders(),
        ])
        if (profilesRes.error) console.error('admin profiles count error:', profilesRes.error)
        if (cropsRes.error) console.error('admin crops count error:', cropsRes.error)
        if (!active) return
        setUserCount(profilesRes.count ?? 0)
        setCropCount(cropsRes.count ?? 0)
        setOrders(orderList)
      } catch (err) {
        console.error('admin dashboard load error:', err)
        if (active) setLoadError(err instanceof Error ? err.message : 'Could not load dashboard data')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [reloadKey])

  const stats = useMemo(
    () => [
      {
        title: t('totalUsers'),
        value: `${userCount}`,
        change: 'Registered profiles',
        icon: Users,
        color: 'bg-blue-50 text-blue-600',
      },
      {
        title: t('totalProducts'),
        value: `${cropCount}`,
        change: 'Crop listings',
        icon: Package,
        color: 'bg-green-50 text-green-600',
      },
      {
        title: t('totalOrders'),
        value: `${orders.length}`,
        change: `${orders.filter((o) => o.status === 'PENDING').length} pending`,
        icon: ShoppingBag,
        color: 'bg-purple-50 text-purple-600',
      },
      {
        title: t('totalRevenue'),
        value: formatCurrency(orders.reduce((sum, o) => sum + o.totalAmount, 0)),
        change: 'From all orders',
        icon: DollarSign,
        color: 'bg-yellow-50 text-yellow-600',
      },
    ],
    [orders, t, userCount, cropCount],
  )

  const recentActivity = useMemo(
    () =>
      orders
        .slice()
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5)
        .map((o) => ({
          id: o.id,
          type: 'order' as const,
          message: `Order ${o.id} — ${o.status}`,
          time: formatDate(o.createdAt),
          status: o.status === 'DELIVERED' ? 'success' : o.status === 'PENDING' ? 'warning' : 'info',
        })),
    [orders],
  )

  const pendingApprovals = useMemo(() => [], [])

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">{t('adminDashboard')}</h1>
          <p className="text-muted-foreground">{t('platformOverview')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading dashboard data...
        </div>
      )}

      {!loading && loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-green-600 mt-1">{stat.change}</p>
                </div>
                <div className={`p-3 rounded-full ${stat.color}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('recentActivity')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      activity.status === 'info'
                        ? 'bg-blue-100'
                        : activity.status === 'success'
                          ? 'bg-green-100'
                          : activity.status === 'warning'
                            ? 'bg-yellow-100'
                            : 'bg-red-100'
                    }`}
                  />
                  <div className="flex-1">
                    <p className="text-sm">{activity.message}</p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                </div>
              ))}
              {recentActivity.length === 0 && (
                <p className="text-sm text-muted-foreground">{t('noData')}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              {t('pendingApprovals')}
            </CardTitle>
            <Badge>{pendingApprovals.length}</Badge>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingApprovals.length === 0 && (
                <p className="text-sm text-muted-foreground">{t('noData')}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Users className="h-10 w-10 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">{t('manageUsers')}</p>
                <p className="font-semibold">{userCount} users</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Package className="h-10 w-10 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">{t('manageProducts')}</p>
                <p className="font-semibold">{cropCount} products</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => (window.location.href = '/admin/escrow')}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <ShoppingBag className="h-10 w-10 text-indigo-500" />
              <div>
                <p className="text-sm text-muted-foreground">Escrow Transactions</p>
                <p className="font-semibold">{orders.length} orders</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
