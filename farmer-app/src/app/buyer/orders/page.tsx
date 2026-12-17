'use client'

import { Label } from '@/components/ui/label'
import { useState, useMemo } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Search, Package, Truck, Star, MapPin } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { useOrderStore, seedBuyer } from '@/stores/app-data-store'
import Image from 'next/image'

const statusOptions = [
  { value: 'all', label: 'All Status' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export default function BuyerOrdersPage() {
  const t = useI18nStore((s) => s.t)
  const { orders } = useOrderStore()
  const buyerOrders = useMemo(() => (Array.isArray(orders) ? orders : []).filter((o) => o.buyerId === seedBuyer.id), [orders])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [reviewDialog, setReviewDialog] = useState(false)

  const filteredOrders = useMemo(() => {
    return (Array.isArray(buyerOrders) ? buyerOrders : []).filter((o) => {
      const matchesSearch = o.id.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [buyerOrders, searchQuery, statusFilter])

  const selectedOrder = useMemo(
    () => (Array.isArray(buyerOrders) ? buyerOrders : []).find((o) => o.id === selectedOrderId) ?? null,
    [buyerOrders, selectedOrderId],
  )

  const statusColor: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    CONFIRMED: 'bg-blue-100 text-blue-800',
    DISPATCHED: 'bg-purple-100 text-purple-800',
    DELIVERED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-800',
    PROCESSING: 'bg-indigo-100 text-indigo-800',
    SHIPPED: 'bg-purple-100 text-purple-800',
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{t('myOrders')}</h1>
        <p className="text-muted-foreground">{t('trackAndManageOrders')}</p>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder={t('searchOrders')}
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
            {(Array.isArray(statusOptions) ? statusOptions : []).map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-4">
        {(Array.isArray(filteredOrders) ? filteredOrders : []).map((order) => (
          <Card
            key={order.id}
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => setSelectedOrderId(order.id)}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Package className="h-6 w-6 text-gray-500" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{order.id}</span>
                      <Badge className={statusColor[order.status]}>{order.status}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(order.createdAt)} • {order.items.length} {t('itemQuantity')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-lg">{formatCurrency(order.totalAmount)}</p>
                  {order.trackingId && (
                    <p className="text-xs text-muted-foreground font-mono">{order.trackingId}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Order Detail Dialog */}
      <Dialog open={!!selectedOrderId} onOpenChange={() => setSelectedOrderId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('orderDetails')}</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="font-medium">{selectedOrder.id}</span>
                <Badge className={statusColor[selectedOrder.status]}>{selectedOrder.status}</Badge>
              </div>

              {/* Product thumbnails */}
              <div>
                <p className="text-sm text-muted-foreground mb-2">{t('items')}</p>
                {selectedOrder.items.map((item, i) => (
                  <div key={i} className="flex items-start gap-3 text-sm">
                    {item.product?.images[0] ? (
                      <Image
                        src={item.product.images[0]}
                        alt={item.product.name}
                        width={40}
                        height={40}
                        className="rounded object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center">
                        📦
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.product?.name}</p>
                      <p className="text-muted-foreground">
                        {t('qty')} {item.quantity} — {formatCurrency(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
                <div className="flex justify-between font-bold mt-2 pt-2 border-t">
                  <span>{t('total')}</span>
                  <span>{formatCurrency(selectedOrder.totalAmount)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state}</span>
              </div>

              {selectedOrder.trackingId && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-muted-foreground">{t('trackingId')}</p>
                  <p className="font-mono font-medium">{selectedOrder.trackingId}</p>
                </div>
              )}

              {selectedOrder.deliveryPartner && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-muted-foreground">{t('shipped')} Partner</p>
                  <p className="font-medium">{selectedOrder.deliveryPartner}</p>
                </div>
              )}

              {selectedOrder.status === 'DELIVERED' && selectedOrder.deliveredAt && (
                <p className="text-sm text-gray-500">
                  {t('delivered')} on {formatDate(selectedOrder.deliveredAt)}
                </p>
              )}

              {selectedOrder.status === 'DELIVERED' && (
                <Button className="w-full" onClick={() => { setSelectedOrderId(null); setReviewDialog(true) }}>
                  <Star className="h-4 w-4 mr-2" />
                  {t('writeReview')}
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      <Dialog open={reviewDialog} onOpenChange={setReviewDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('writeReview')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t('rating')}</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} className="transition-colors hover:text-yellow-400">
                    <Star className="h-6 w-6 text-gray-300" />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t('yourReview')}</Label>
              <Textarea
                placeholder={t('shareYourExperience')}
                rows={4}
              />
            </div>
            <Button className="w-full" onClick={() => setReviewDialog(false)}>
              {t('submitReview')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
