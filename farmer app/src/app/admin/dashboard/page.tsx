'use client'

import { useMemo } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Users, Package, ShoppingBag, DollarSign, TrendingUp, AlertTriangle } from 'lucide-react'
import { useOrderStore, seedFarmer, seedBuyer, seedBuyer2 } from '@/stores/app-data-store'
import { formatCurrency } from '@/lib/utils'

export default function AdminDashboard() {
  const t = useI18nStore((s) => s.t)
  const { orders } = useOrderStore()

  const stats = useMemo(
    () => [
      {
        title: t('totalUsers'),
        value: `8`,
        change: '+2 active users',
        icon: Users,
        color: 'bg-blue-50 text-blue-600',
      },
      {
        title: t('totalProducts'),
        value: '6',
        change: '+6 listed',
        icon: Package,
        color: 'bg-green-50 text-green-600',
      },
      {
        title: t('totalOrders'),
        value: `${(Array.isArray(orders) ? orders.length : 0)}`,
        change: `${(Array.isArray(orders) ? orders : []).filter(o => o.status === 'PENDING').length} pending`,
        icon: ShoppingBag,
        color: 'bg-purple-50 text-purple-600',
      },
      {
        title: t('totalRevenue'),
        value: formatCurrency((Array.isArray(orders) ? orders : []).reduce((sum, o) => sum + o.totalAmount, 0)),
        change: '+18.2%',
        icon: DollarSign,
        color: 'bg-yellow-50 text-yellow-600',
      },
    ],
    [orders, t],
  )

  const recentActivity = useMemo(
    () =>
      orders
        .slice()
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5)
        .map((o, idx) => ({
          id: o.id,
          type: 'order' as const,
          message: `Order ${o.id} — ${o.status}`,
          time: idx === 0 ? 'just now' : `${idx + 1} min ago`,
          status: o.status === 'DELIVERED' ? 'success' : o.status === 'PENDING' ? 'warning' : 'info',
        })),
    [orders],
  )

  const pendingApprovals = useMemo(() => [], [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{t('adminDashboard')}</h1>
        <p className="text-muted-foreground">{t('platformOverview')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(Array.isArray(stats) ? stats : []).map((stat: any) => (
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
        {/* Recent Activity */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('recentActivity')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(Array.isArray(recentActivity) ? recentActivity : []).map((activity: any) => (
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
              {(Array.isArray(recentActivity) ? recentActivity.length : 0) === 0 && (
                <p className="text-sm text-muted-foreground">{t('noData')}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Pending Approvals */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              {t('pendingApprovals')}
            </CardTitle>
            <Badge>{(Array.isArray(pendingApprovals) ? pendingApprovals.length : 0)}</Badge>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(Array.isArray(pendingApprovals) ? pendingApprovals.length : 0) === 0 && (
                <p className="text-sm text-muted-foreground">{t('noData')}</p>
              )}
              {(Array.isArray(pendingApprovals) ? pendingApprovals : []).map((item: any) => (
                <div key={item.id} className="p-3 border rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.type} by {item.farmer}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" className="text-green-600">
                        {t('approve')}
                      </Button>
                      <Button size="sm" variant="outline" className="text-red-600">
                        {t('reject')}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Users className="h-10 w-10 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">{t('manageUsers')}</p>
                <p className="font-semibold">8 users</p>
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
                <p className="font-semibold">6 products</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <ShoppingBag className="h-10 w-10 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground">{t('manageAllOrders')}</p>
                <p className="font-semibold">{(Array.isArray(orders) ? orders.length : 0)} orders</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}