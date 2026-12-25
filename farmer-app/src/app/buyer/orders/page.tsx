'use client'

import { Label } from '@/components/ui/label'
import { useState, useMemo, useEffect, useCallback } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Search, Package, Star, MapPin, Loader2, RefreshCw, XCircle, Calendar, MessageCircle, Phone } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { buildTelUrl, buildWhatsAppUrl } from '@/lib/contact'
import { notify } from '@/lib/notify'
import { supabase } from '@/lib/supabase'
import {
  fetchOrdersForBuyer,
  updateOrderStatusInSupabase,
  type RemoteOrder,
} from '@/lib/orders'
import { createReview } from '@/lib/reviews'

const statusOptions = [
  { value: 'all', en: 'All Status', te: 'అన్ని స్థితులు' },
  { value: 'PENDING', en: 'Pending', te: 'పెండింగ్' },
  { value: 'CONFIRMED', en: 'Confirmed', te: 'ధృవీకరించబడింది' },
  { value: 'DISPATCHED', en: 'Dispatched', te: 'పంపిణీ అయ్యింది' },
  { value: 'DELIVERED', en: 'Delivered', te: 'డెలివరీ అయ్యింది' },
  { value: 'CANCELLED', en: 'Cancelled', te: 'రద్దు చేయబడింది' },
]

export default function BuyerOrdersPage() {
  const t = useI18nStore((s) => s.t)
  const lang = useI18nStore((s) => s.lang)
  const user = useAuthStore((s) => s.user)
  const [buyerOrders, setBuyerOrders] = useState<RemoteOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportOrder, setReportOrder] = useState<RemoteOrder | null>(null)
  const [issueType, setIssueType] = useState('Quality')
  const [issueDesc, setIssueDesc] = useState('')
  const [reporting, setReporting] = useState(false)
  const [reviewDialog, setReviewDialog] = useState(false)
  const [reviewOrder, setReviewOrder] = useState<RemoteOrder | null>(null)
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewComment, setReviewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const loadOrders = async () => {
      setLoading(true)
      setError(null)
            try {
        let buyerId = user?.id
        if (!buyerId) {
          try {
            const raw = localStorage.getItem('ff_user')
            if (raw) {
              const parsed = JSON.parse(raw)
              buyerId = parsed?.id || parsed?.phone || parsed?.email || parsed?.name
            }
          } catch {
            buyerId = undefined
          }
        }
        if (!buyerId) {
          try {
            const { auth } = await import('@/lib/firebase')
            if (auth?.currentUser?.uid) buyerId = auth.currentUser.uid
          } catch {
            // ignore
          }
        }
        if (!buyerId) {
          if (active) setBuyerOrders([])
          return
        }
        const list = await fetchOrdersForBuyer(buyerId)
        let localMap: Record<string, string> = {}
        try {
          localMap = JSON.parse(localStorage.getItem('ff_order_otps') || '{}')
        } catch {
          localMap = {}
        }
        const withOtp = list.map((o) => {
          const otp = localMap[o.id]
          return otp ? { ...o, otp, deliveryOtp: otp } : o
        })
        if (active) setBuyerOrders(withOtp)
      } catch (err) {
        console.error('Buyer orders fetch error:', err)
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not load orders')
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadOrders()
    return () => {
      active = false
    }
  }, [user?.id, reloadKey])

  // Real-time updates for this buyer's orders.
  useEffect(() => {
    if (typeof window === 'undefined' || !user?.id) return
    const channel = supabase
      .channel(`buyer-orders-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        setReloadKey((k) => k + 1)
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [user?.id])

  const allOrders = buyerOrders

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return allOrders.filter((o) => {
      const matchesSearch =
        !q ||
        (o.orderCode ?? o.id).toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        (o.cropName ?? '').toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [allOrders, searchQuery, statusFilter])

  const selectedOrder = useMemo(
    () => allOrders.find((o) => o.id === selectedOrderId) ?? null,
    [allOrders, selectedOrderId],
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

  const statusLabel = useCallback(
    (status: string): string => {
      const map: Record<string, { en: string; te: string }> = {
        PENDING: { en: 'Pending', te: 'పెండింగ్' },
        CONFIRMED: { en: 'Confirmed', te: 'ధృవీకరించబడింది' },
        DISPATCHED: { en: 'Dispatched', te: 'పంపిణీ అయ్యింది' },
        DELIVERED: { en: 'Delivered', te: 'డెలివరీ అయ్యింది' },
        CANCELLED: { en: 'Cancelled', te: 'రద్దు చేయబడింది' },
      }
      const label = map[status]
      if (!label) return status
      return lang === 'te' ? label.te : label.en
    },
    [lang],
  )

  const handleCancelOrder = useCallback(
    async (order: RemoteOrder) => {
      if (order.status !== 'PENDING' || cancellingId) return
      setCancellingId(order.id)
      try {
        await updateOrderStatusInSupabase(order.id, 'CANCELLED')
        setBuyerOrders((prev) =>
          prev.map((o) =>
            o.id === order.id ? { ...o, status: 'CANCELLED', updatedAt: new Date() } : o,
          ),
        )
        notify(
          lang === 'te' ? 'ఆర్డర్ రద్దు చేయబడింది' : 'Order cancelled',
          lang === 'te'
            ? `ఆర్డర్ ${order.id} రద్దు చేయబడింది.`
            : `Order ${order.id} was cancelled.`,
          'success',
        )
      } catch (err) {
        console.error('Cancel order error:', err)
        notify(
          lang === 'te' ? 'రద్దు విఫలమైంది' : 'Could not cancel',
          err instanceof Error ? err.message : 'Could not cancel the order',
          'error',
        )
      } finally {
        setCancellingId(null)
      }
    },
    [lang, cancellingId],
  )

  const handleSubmitReview = useCallback(async () => {
    if (!reviewOrder) return
    if (reviewRating < 1 || reviewRating > 5) {
      notify(
        lang === 'te' ? 'రేటింగ్ అవసరం' : 'Rating required',
        lang === 'te' ? '1 నుండి 5 స్టార్లు ఎంచుకోండి.' : 'Please choose 1 to 5 stars.',
        'warning',
      )
      return
    }

        let buyerId = user?.id
    if (!buyerId) {
      try {
        const raw = localStorage.getItem('ff_user')
        if (raw) {
          const parsed = JSON.parse(raw)
          buyerId = parsed?.id || parsed?.phone || parsed?.email || parsed?.name
        }
      } catch {
        buyerId = undefined
      }
    }
    if (!buyerId) {
      try {
        const { auth } = await import('@/lib/firebase')
        if (auth?.currentUser?.uid) buyerId = auth.currentUser.uid
      } catch {
        // ignore
      }
    }
    if (!buyerId) {
      notify(
        lang === 'te' ? 'లాగిన్ అవసరం' : 'Login required',
        lang === 'te' ? 'సమీక్ష ఇవ్వడానికి దయచేసి లాగిన్ అవ్వండి.' : 'Please log in to submit a review.',
        'warning',
      )
      return
    }

    const item = reviewOrder.items[0]
    const cropId = item?.productId || item?.product?.id || ''
    const farmerId = item?.farmerId || ''
    if (!cropId || !farmerId) {
      notify(
        lang === 'te' ? 'సమీక్ష విఫలమైంది' : 'Could not submit review',
        lang === 'te' ? 'పంట లేదా రైతు వివరాలు లేవు.' : 'Missing crop or farmer details for this order.',
        'error',
      )
      return
    }

    setSubmittingReview(true)
    try {
      await createReview({
        order_id: reviewOrder.id,
        crop_id: cropId,
        farmer_id: farmerId,
        buyer_id: buyerId,
        rating: reviewRating,
        comment: reviewComment.trim(),
      })
      notify(
        lang === 'te' ? 'సమీక్ష సమర్పించబడింది' : 'Review submitted',
        lang === 'te' ? 'మీ సమీక్షకు ధన్యవాదాలు.' : 'Thank you for your review.',
        'success',
      )
      setReviewDialog(false)
      setReviewOrder(null)
      setReviewRating(0)
      setReviewComment('')
    } catch (err) {
      console.error('Review submit error:', err)
      notify(
        lang === 'te' ? 'సమీక్ష విఫలమైంది' : 'Could not submit review',
        err instanceof Error ? err.message : 'Could not submit review',
        'error',
      )
    } finally {
      setSubmittingReview(false)
    }
  }, [reviewOrder, reviewRating, reviewComment, user?.id, lang])

  const submitReport = async () => {
    if (!reportOrder) return
    setReporting(true)
    try {
      const buyerName = reportOrder.buyerName || user?.name || 'Buyer'
      await supabase.from('disputes').insert({
        order_id: reportOrder.id,
        raised_by_name: buyerName,
        role: 'buyer',
        issue_type: issueType,
        description: issueDesc.trim(),
        status: 'open',
      })
      notify(
        lang === 'te' ? 'ఫిర్యాదు సమర్పించబడింది' : 'Report submitted',
        lang === 'te' ? 'మీ ఫిర్యాదు అందింది.' : 'Your complaint has been submitted.',
        'success',
      )
      setReportOpen(false)
      setReportOrder(null)
      setIssueDesc('')
    } catch (err) {
      console.error('report submit error:', err)
      notify(
        lang === 'te' ? 'ఫిర్యాదు విఫలమైంది' : 'Could not submit report',
        err instanceof Error ? err.message : 'Could not submit report',
        'error',
      )
    } finally {
      setReporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">{t('myOrders')}</h1>
          <p className="text-muted-foreground">{t('trackAndManageOrders')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          {lang === 'te' ? 'రిఫ్రెష్' : 'Refresh'}
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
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
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder={t('status')} />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {lang === 'te' ? opt.te : opt.en}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>{lang === 'te' ? 'ఆర్డర్లు లోడ్ అవుతున్నాయి...' : 'Loading orders...'}</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-3 flex-wrap">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
            {lang === 'te' ? 'మళ్లీ ప్రయత్నించండి' : 'Try again'}
          </Button>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const item = order.items[0]
            const cropName = order.cropName || item?.product?.name || 'Crop'
            const addressText = order.deliveryAddressText || order.shippingAddress?.street || ''
            const qty = item?.quantity ?? 0
            const contactMessage =
              lang === 'te'
                ? `నమస్కారం, నా ఆర్డర్ #${order.id} — ${cropName} (${qty} కిలోలు) గురించి అడగాలనుకుంటున్నాను.`
                : `Hello, I want to ask about my order #${order.id} for ${cropName} (${qty} kg).`
            const whatsappUrl = buildWhatsAppUrl(order.farmerPhone, contactMessage)
            const callUrl = buildTelUrl(order.farmerPhone)
            return (
              <Card
                key={order.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setSelectedOrderId(order.id)}
              >
                <CardContent className="p-3 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                    <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                        {order.cropImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={order.cropImage}
                            alt={cropName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package className="h-6 w-6 text-gray-500" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold">{cropName}</span>
                          <Badge className={statusColor[order.status] ?? 'bg-gray-100 text-gray-800'}>
                            {statusLabel(order.status)}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {t('qty')} {item?.quantity ?? 0} • {formatDate(order.createdAt)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {lang === 'te' ? 'ఆర్డర్' : 'Order'} #{order.orderCode || order.id}
                        </p>
                                                {addressText && (
                          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {addressText}
                          </p>
                        )}
                        {(order.otp || order.deliveryOtp) &&
                          order.status !== 'DELIVERED' &&
                          order.status !== 'CANCELLED' && (
                            <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2">
                              <p className="text-sm font-bold text-emerald-700">
                                {lang === 'te' ? 'డెలివరీ OTP' : 'Delivery OTP'}: {order.otp || order.deliveryOtp}
                              </p>
                              <div className="mt-1 flex items-center gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    const otp = order.otp || order.deliveryOtp || ''
                                    if (navigator?.clipboard) {
                                      navigator.clipboard.writeText(otp).catch(() => {})
                                    }
                                    notify(
                                      lang === 'te' ? 'కాపీ అయ్యింది' : 'Copied',
                                      lang === 'te' ? 'OTP కాపీ అయ్యింది.' : 'OTP copied.',
                                      'success',
                                    )
                                  }}
                                >
                                  {lang === 'te' ? 'కాపీ' : 'Copy'}
                                </Button>
                                <span className="text-[11px] text-amber-700">
                                  {lang === 'te'
                                    ? 'పంట వచ్చి నాణ్యత తనిఖీ అయ్యాక మాత్రమే రైతుకు ఇవ్వండి.'
                                    : 'Share with the farmer only after the crop arrives and quality is checked.'}
                                </span>
                              </div>
                            </div>
                          )}
                      </div>
                    </div>
                    <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <p className="font-bold text-lg">{formatCurrency(order.totalAmount)}</p>
                      {(whatsappUrl || callUrl) && (
                        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                          {whatsappUrl && (
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-10 sm:h-8 items-center justify-center gap-1.5 rounded-md border border-green-200 bg-green-50 px-3 sm:px-2.5 text-xs font-medium text-green-700 transition-colors hover:bg-green-100"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                          )}
                          {callUrl && (
                            <a
                              href={callUrl}
                              className="inline-flex h-10 sm:h-8 items-center justify-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 sm:px-2.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              {lang === 'te' ? 'కాల్' : 'Call'}
                            </a>
                          )}
                        </div>
                      )}
                      {order.status === 'PENDING' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                          disabled={cancellingId === order.id}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleCancelOrder(order)
                          }}
                        >
                          <XCircle className="h-3.5 w-3.5 mr-1" />
                          {cancellingId === order.id
                            ? lang === 'te'
                              ? 'రద్దు చేస్తున్నాం...'
                              : 'Cancelling...'
                            : lang === 'te'
                            ? 'ఆర్డర్ రద్దు చేయండి'
                            : 'Cancel order'}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {!loading && !error && filteredOrders.length === 0 && (
        <div className="text-center py-12">
          <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-muted-foreground">
            {allOrders.length === 0
              ? lang === 'te'
                ? 'మీకు ఇంకా ఆర్డర్లు ఏమీ లేవు.'
                : 'You have no orders yet.'
              : t('noProductsMatching')}
          </p>
          {allOrders.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSearchQuery('')
                setStatusFilter('all')
              }}
            >
              {lang === 'te' ? 'ఫిల్టర్లు క్లియర్ చేయండి' : 'Clear filters'}
            </Button>
          )}
        </div>
      )}

      {/* Order Detail Dialog */}
      <Dialog open={!!selectedOrderId} onOpenChange={() => setSelectedOrderId(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('orderDetails')}</DialogTitle>
          </DialogHeader>
          {selectedOrder && (() => {
            const item = selectedOrder.items[0]
            const cropName = selectedOrder.cropName || item?.product?.name || 'Crop'
            const addressText =
              selectedOrder.deliveryAddressText || selectedOrder.shippingAddress?.street || ''
            return (
              <div className="space-y-4">
                <div className="flex justify-between items-center gap-2">
                  <span className="font-medium">#{selectedOrder.orderCode || selectedOrder.id}</span>
                  <Badge className={statusColor[selectedOrder.status] ?? 'bg-gray-100 text-gray-800'}>
                    {statusLabel(selectedOrder.status)}
                  </Badge>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-2">{t('items')}</p>
                  <div className="flex items-start gap-3 text-sm">
                    <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {selectedOrder.cropImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedOrder.cropImage}
                          alt={cropName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>📦</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{cropName}</p>
                      <p className="text-muted-foreground">
                        {t('qty')} {item?.quantity ?? 0} — {formatCurrency(selectedOrder.totalAmount)}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-between font-bold mt-2 pt-2 border-t">
                    <span>{t('total')}</span>
                    <span>{formatCurrency(selectedOrder.totalAmount)}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <span>{addressText || '—'}</span>
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>{formatDate(selectedOrder.createdAt)}</span>
                </div>

                {(() => {
                  const qty = item?.quantity ?? 0
                  const contactMessage =
                    lang === 'te'
                      ? `నమస్కారం, నా ఆర్డర్ #${selectedOrder.id} — ${cropName} (${qty} కిలోలు) గురించి అడగాలనుకుంటున్నాను.`
                      : `Hello, I want to ask about my order #${selectedOrder.id} for ${cropName} (${qty} kg).`
                  const whatsappUrl = buildWhatsAppUrl(selectedOrder.farmerPhone, contactMessage)
                  const callUrl = buildTelUrl(selectedOrder.farmerPhone)
                  if (!whatsappUrl && !callUrl) return null
                  return (
                    <div className="grid grid-cols-2 gap-2">
                      {whatsappUrl && (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-green-200 bg-green-50 px-3 text-sm font-medium text-green-700 transition-colors hover:bg-green-100"
                        >
                          <MessageCircle className="h-4 w-4" />
                          WhatsApp
                        </a>
                      )}
                      {callUrl && (
                        <a
                          href={callUrl}
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100"
                        >
                          <Phone className="h-4 w-4" />
                          {lang === 'te' ? 'కాల్' : 'Call'}
                        </a>
                      )}
                    </div>
                  )
                })()}

                <Button
                  variant="outline"
                  className="w-full border-amber-200 text-amber-700 hover:bg-amber-50"
                  onClick={() => {
                    setReportOrder(selectedOrder)
                    setIssueType('Quality')
                    setIssueDesc('')
                    setReportOpen(true)
                  }}
                >
                  {lang === 'te' ? 'ఫిర్యాదు చేయండి (Report Issue)' : 'Report Issue (ఫిర్యాదు చేయండి)'}
                </Button>

                {selectedOrder.status === 'PENDING' && (
                  <Button
                    variant="outline"
                    className="w-full text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                    disabled={cancellingId === selectedOrder.id}
                    onClick={() => handleCancelOrder(selectedOrder)}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    {cancellingId === selectedOrder.id
                      ? lang === 'te'
                        ? 'రద్దు చేస్తున్నాం...'
                        : 'Cancelling...'
                      : lang === 'te'
                      ? 'ఆర్డర్ రద్దు చేయండి'
                      : 'Cancel order'}
                  </Button>
                )}

                {selectedOrder.status === 'DELIVERED' && (
                  <Button
                    className="w-full"
                    onClick={() => {
                      setReviewOrder(selectedOrder)
                      setReviewRating(0)
                      setReviewComment('')
                      setSelectedOrderId(null)
                      setReviewDialog(true)
                    }}
                  >
                    <Star className="h-4 w-4 mr-2" />
                    {t('writeReview')}
                  </Button>
                )}
              </div>
            )
          })()}
        </DialogContent>
      </Dialog>

      {/* Report Issue Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="max-w-md rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle>
              {lang === 'te' ? 'ఫిర్యాదు చేయండి (Report Issue)' : 'Report Issue (ఫిర్యాదు చేయండి)'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-600">
                {lang === 'te' ? 'సమస్య రకం' : 'Issue type'}
              </label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              >
                <option value="Weight">Weight</option>
                <option value="Quality">Quality</option>
                <option value="Payment">Payment</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-600">
                {lang === 'te' ? 'వివరణ' : 'Description'}
              </label>
              <textarea
                value={issueDesc}
                onChange={(e) => setIssueDesc(e.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                rows={4}
                placeholder={lang === 'te' ? 'మీ సమస్య వివరించండి' : 'Describe your issue'}
              />
            </div>
            <Button type="button" className="w-full" onClick={submitReport} disabled={reporting}>
              {reporting
                ? lang === 'te'
                  ? 'సమర్పిస్తున్నాం...'
                  : 'Submitting...'
                : lang === 'te'
                ? 'సమర్పించండి'
                : 'Submit'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      <Dialog
        open={reviewDialog}
        onOpenChange={(open) => {
          setReviewDialog(open)
          if (!open) {
            setReviewOrder(null)
            setReviewRating(0)
            setReviewComment('')
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('writeReview')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
                            {reviewOrder && (
              <p className="text-sm text-muted-foreground">
                {reviewOrder.cropName || reviewOrder.items[0]?.product?.name || 'Crop'} — #{reviewOrder.orderCode || reviewOrder.id}
              </p>
            )}
            <div className="space-y-2">
              <Label>{t('rating')}</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1.5 transition-colors hover:text-yellow-400"
                    aria-label={`${star} star`}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= reviewRating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t('yourReview')}</Label>
              <Textarea
                placeholder={t('shareYourExperience')}
                rows={4}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
              />
            </div>
            <Button className="w-full" onClick={handleSubmitReview} disabled={submittingReview}>
              {submittingReview
                ? lang === 'te'
                  ? 'సమర్పిస్తున్నాం...'
                  : 'Submitting...'
                : t('submitReview')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
