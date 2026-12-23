'use client'

import { useState, useMemo, useEffect } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Eye, Loader2, RefreshCw } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { fetchAllOrders, type RemoteOrder } from '@/lib/orders'

export default function AdminOrdersPage() {
  const t = useI18nStore((s) => s.t)
  const [orders, setOrders] = useState<RemoteOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const list = await fetchAllOrders()
        if (active) setOrders(list)
      } catch (err) {
        console.error('admin orders load error:', err)
        if (active) setLoadError(err instanceof Error ? err.message : 'Could not load orders')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [reloadKey])

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return orders.filter((o) => {
      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        (o.buyerName ?? '').toLowerCase().includes(q) ||
        (o.cropName ?? '').toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [orders, searchQuery, statusFilter])

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">{t('manageAllOrders')}</h1>
          <p className="text-muted-foreground">{t('monitorAndManageOrders')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder={t('searchOrdersAdmin')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder={t('status')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="CONFIRMED">Confirmed</SelectItem>
            <SelectItem value="DISPATCHED">Dispatched</SelectItem>
            <SelectItem value="DELIVERED">Delivered</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading orders...
        </div>
      )}

      {!loading && loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left p-4 font-medium">Order ID</th>
                <th className="text-left p-4 font-medium">Buyer</th>
                <th className="text-left p-4 font-medium">Farmer</th>
                <th className="text-left p-4 font-medium">Items</th>
                <th className="text-left p-4 font-medium">Total</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Date</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id} className="border-b hover:bg-gray-50">
                  <td className="p-4 font-medium font-mono text-sm">
                    {order.id}
                    <div className="text-[10px] text-gray-500 font-normal">
                      {order.cropName || 'Fresh Produce'}
                      {order.village ? ` • ${order.village}` : ''}
                    </div>
                  </td>
                  <td className="p-4">{order.buyerName ?? t('noData')}</td>
                  <td className="p-4 text-muted-foreground">{order.farmerName ?? '—'}</td>
                  <td className="p-4 text-muted-foreground">{order.items.length} items</td>
                  <td className="p-4 font-medium">{formatCurrency(order.totalAmount)}</td>
                  <td className="p-4">
                    <Badge
                      variant={
                        order.status === 'DELIVERED'
                          ? 'success'
                          : order.status === 'DISPATCHED'
                            ? 'info'
                            : order.status === 'PENDING'
                              ? 'warning'
                              : 'secondary'
                      }
                    >
                      {order.status}
                    </Badge>
                  </td>
                  <td className="p-4 text-sm text-muted-foreground">{formatDate(order.createdAt)}</td>
                  <td className="p-4">
                    <Button variant="ghost" size="icon">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {!loading && !loadError && filteredOrders.length === 0 && (
        <p className="text-center text-muted-foreground">{t('noData')}</p>
      )}
    </div>
  )
}
