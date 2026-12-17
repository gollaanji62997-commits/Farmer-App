'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Package, Eye, Download } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'

const mockOrderHistory = [
  { id: 'ORD-001', date: '2024-03-14', items: [{ name: 'Tomatoes', qty: 2 }], total: 15.47, status: 'DELIVERED', paymentMethod: 'ONLINE' },
  { id: 'ORD-002', date: '2024-03-12', items: [{ name: 'Strawberries', qty: 1 }, { name: 'Eggs', qty: 1 }], total: 12.48, status: 'DELIVERED', paymentMethod: 'COD' },
  { id: 'ORD-003', date: '2024-03-10', items: [{ name: 'Honey', qty: 1 }], total: 12.99, status: 'CANCELLED', paymentMethod: 'ONLINE' },
  { id: 'ORD-004', date: '2024-03-08', items: [{ name: 'Spinach', qty: 3 }], total: 10.47, status: 'DELIVERED', paymentMethod: 'ONLINE' },
]

export default function OrderHistoryPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const filteredOrders = (Array.isArray(mockOrderHistory) ? mockOrderHistory : []).filter(order => {
    const matchesSearch = order.id.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Order History</h1>
        <p className="text-muted-foreground">View your past orders</p>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Search orders..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="DELIVERED">Delivered</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-4">
        {(Array.isArray(filteredOrders) ? filteredOrders : []).map(order => (
          <Card key={order.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Package className="h-6 w-6 text-gray-500" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{order.id}</span>
                      <Badge variant={order.status === 'DELIVERED' ? 'success' : 'destructive'}>
                        {order.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{formatDate(order.date)}</p>
                    <p className="text-sm text-muted-foreground">
                      {order.items.map(i => i.name).join(', ')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-bold text-lg">{formatCurrency(order.total)}</p>
                    <p className="text-xs text-muted-foreground">{order.paymentMethod}</p>
                  </div>
                  <Button variant="ghost" size="icon">
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(Array.isArray(filteredOrders) ? filteredOrders.length : 0) === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No orders found</p>
        </div>
      )}
    </div>
  )
}
