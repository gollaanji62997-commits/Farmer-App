
'use client'

import { useState, useMemo } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Eye } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { useOrderStore, seedBuyer, seedBuyer2, seedFarmer, seedFarmer2 } from '@/stores/app-data-store'

function farmerLabelForOrder(order: { items: { farmerId: string }[] }) {
  const farmerId = order.items[0]?.farmerId
  if (farmerId === seedFarmer.id) return seedFarmer.name
  if (farmerId === seedFarmer2.id) return seedFarmer2.name
  return 'Unknown Farmer'
}

export default function AdminOrdersPage() {
  const t = useI18nStore((s) => s.t)
  const { orders } = useOrderStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  

  const filteredOrders = useMemo(() => {
    return (Array.isArray(orders) ? orders : []).filter((o) => {
      const matchesSearch =
        o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.buyer?.name.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [orders, searchQuery, statusFilter])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{t('manageAllOrders')}</h1>
        <p className="text-muted-foreground">{t('monitorAndManageOrders')}</p>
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
              {(Array.isArray(filteredOrders) ? filteredOrders : []).map((order) => (
                <tr key={order.id} className="border-b hover:bg-gray-50">
                  <td className="p-4 font-medium font-mono text-sm">{order.id}</td>
                  <td className="p-4">{order.buyer?.name ?? t('noData')}</td>
                  <td className="p-4 text-muted-foreground">{farmerLabelForOrder(order)}</td>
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

      {(Array.isArray(filteredOrders) ? filteredOrders.length : 0) === 0 && (
        <p className="text-center text-muted-foreground">{t('noData')}</p>
      )}
    </div>
  )
}
