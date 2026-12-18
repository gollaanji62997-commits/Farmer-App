'use client'
import { Badge } from '@/components/ui/badge'
import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { useAuthStore } from '@/stores/auth-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Package,
  Truck,
  CheckCircle,
  Clock,
  MapPin,
  FileText,
  MessageCircle,
  Smartphone,
  ShieldCheck,
  Loader2,
  RefreshCw,
  Phone,
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { buildTelUrl, buildWhatsAppUrl } from '@/lib/contact'
import { Order, OrderStatus } from '@/types'
import { useOrderStore, seedFarmer } from '@/stores/app-data-store'
import { notify } from '@/lib/notify'
import { supabase } from '@/lib/supabase'
import {
  fetchOrdersForFarmer,
  updateOrderStatusInSupabase,
  type RemoteOrder,
} from '@/lib/orders'
import OrderRouteMap from '@/components/modules/OrderRouteMap'

interface NextAction {
  label: string
  nextStatus: OrderStatus
}

const OTP_STORAGE_KEY = 'farmer_order_otps_v1'

function loadOtps(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(OTP_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {}
  } catch {
    return {}
  }
}

function saveOtps(otps: Record<string, string>): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(OTP_STORAGE_KEY, JSON.stringify(otps))
  } catch {
    // ignore write errors
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export default function FarmerOrdersPage() {
  const t = useI18nStore((s) => s.t)
  const lang = useI18nStore((s) => s.lang)
  const { user } = useAuthStore()
  const { orders, updateOrderStatus } = useOrderStore()
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [mapOrderId, setMapOrderId] = useState<string | null>(null)
  const [otpOrderId, setOtpOrderId] = useState<string | null>(null)
  const [otpValues, setOtpValues] = useState<Record<string, string>>(() => loadOtps())
  const [otpInput, setOtpInput] = useState('')
  const [otpError, setOtpError] = useState<string | null>(null)
  const [remoteOrders, setRemoteOrders] = useState<RemoteOrder[]>([])
  const [remoteLoading, setRemoteLoading] = useState(true)
  const [remoteError, setRemoteError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const prevOrderCountRef = useRef<number | null>(null)

  useEffect(() => {
    let active = true
    const loadRemoteOrders = async () => {
      setRemoteLoading(true)
      setRemoteError(null)
      try {
        let farmerId = user?.id
        if (!farmerId) {
          const { data: authData, error: authError } = await supabase.auth.getUser()
          if (authError) {
            console.error('Auth getUser error:', authError)
          }
          farmerId = authData.user?.id
        }
        if (!farmerId) {
          if (active) setRemoteOrders([])
          return
        }
        const list = await fetchOrdersForFarmer(farmerId)
        if (active) setRemoteOrders(list)
      } catch (err) {
        console.error('Farmer orders fetch error:', err)
        if (active) {
          setRemoteError(err instanceof Error ? err.message : 'Could not load orders')
        }
      } finally {
        if (active) setRemoteLoading(false)
      }
    }
    loadRemoteOrders()
    return () => {
      active = false
    }
  }, [user?.id, reloadKey])

  const localOrders = useMemo(() => {
    const safeOrders = Array.isArray(orders) ? orders : []
    const farmerIds = new Set([seedFarmer.id, user?.id].filter(Boolean) as string[])
    const matched = safeOrders.filter((o: any) => {
      const items = Array.isArray(o?.items) ? o.items : []
      return items.some((i: any) => farmerIds.has(i?.farmerId))
    })
    return matched.length > 0 ? matched : safeOrders
  }, [orders, user?.id])

  const myOrders = useMemo<Order[]>(() => {
    const remoteIds = new Set(remoteOrders.map((o) => o.id))
    const localOnly = localOrders.filter((o: any) => !remoteIds.has(String(o?.id)))
    return [...remoteOrders, ...localOnly]
  }, [remoteOrders, localOrders])

  const selectedOrder = useMemo(
    () => myOrders.find((o: any) => o?.id === selectedOrderId) ?? null,
    [myOrders, selectedOrderId],
  )

  const otpOrder = useMemo(
    () => myOrders.find((o: any) => o?.id === otpOrderId) ?? null,
    [myOrders, otpOrderId],
  )

  const mapOrder = useMemo(
    () => myOrders.find((o: any) => o?.id === mapOrderId) ?? null,
    [myOrders, mapOrderId],
  )

  // Detect newly arrived orders and play a chime + toast.
  useEffect(() => {
    const count = myOrders.length
    if (prevOrderCountRef.current === null) {
      prevOrderCountRef.current = count
      return
    }
    if (count > prevOrderCountRef.current) {
      notify(
        lang === 'te' ? 'కొత్త ఆర్డర్ వచ్చింది!' : 'New order received!',
        lang === 'te'
          ? 'మీకు కొత్త ఆర్డర్ వచ్చింది. ఆర్డర్ల బోర్డును చూడండి.'
          : 'A new order has arrived. Check your orders board.',
        'info',
      )
    }
    prevOrderCountRef.current = count
  }, [myOrders.length, lang])

  const getOrCreateOtp = useCallback(
    (orderId: string): string => {
      const existing = otpValues[orderId]
      if (existing) return existing
      const code = String(Math.floor(1000 + Math.random() * 9000))
      const next = { ...otpValues, [orderId]: code }
      setOtpValues(next)
      saveOtps(next)
      return code
    },
    [otpValues],
  )

  const openOtpDialog = useCallback(
    (orderId: string) => {
      getOrCreateOtp(orderId)
      setOtpInput('')
      setOtpError(null)
      setOtpOrderId(orderId)
      setSelectedOrderId(null)
    },
    [getOrCreateOtp],
  )

  const getNextAction = useCallback(
    (status: OrderStatus, isRemote = false): NextAction | null => {
      if (status === 'PENDING') return { label: t('confirm'), nextStatus: 'CONFIRMED' }
      if (isRemote) {
        if (status === 'CONFIRMED' || status === 'DISPATCHED') {
          return { label: t('markAsDelivered'), nextStatus: 'DELIVERED' }
        }
        return null
      }
      if (status === 'CONFIRMED') return { label: t('markAsShipped'), nextStatus: 'DISPATCHED' }
      if (status === 'DISPATCHED') return { label: t('markAsDelivered'), nextStatus: 'DELIVERED' }
      return null
    },
    [t],
  )

  const statusText = useCallback(
    (status: OrderStatus): string => {
      if (lang === 'te') {
        if (status === 'CONFIRMED') return 'ధృవీకరించబడింది'
        if (status === 'DISPATCHED') return 'పంపిణీ అయ్యింది'
        if (status === 'DELIVERED') return 'డెలివరీ అయ్యింది'
        if (status === 'CANCELLED') return 'రద్దు చేయబడింది'
        return 'పెండింగ్'
      }
      if (status === 'CONFIRMED') return 'Confirmed'
      if (status === 'DISPATCHED') return 'Shipped'
      if (status === 'DELIVERED') return 'Delivered'
      if (status === 'CANCELLED') return 'Cancelled'
      return 'Pending'
    },
    [lang],
  )

  const handleAction = useCallback(
    async (order: Order, nextStatus: OrderStatus) => {
      const isRemote = Boolean((order as RemoteOrder).isRemote)
      if (isRemote) {
        try {
          await updateOrderStatusInSupabase(order.id, nextStatus)
          setRemoteOrders((prev) =>
            prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus, updatedAt: new Date() } : o)),
          )
          notify(
            lang === 'te' ? `ఆర్డర్ ${order.id} నవీకరించబడింది` : `Order ${order.id} updated`,
            lang === 'te' ? `స్థితి: ${statusText(nextStatus)}` : `Status: ${statusText(nextStatus)}`,
            'success',
          )
        } catch (err) {
          console.error('Order status update error:', err)
          notify(
            lang === 'te' ? 'స్థితి నవీకరణ విఫలమైంది' : 'Could not update status',
            err instanceof Error ? err.message : 'Could not update order status',
            'error',
          )
        }
        return
      }
      if (nextStatus === 'DELIVERED') {
        openOtpDialog(order.id)
        return
      }
      updateOrderStatus(order.id, nextStatus)
      notify(
        lang === 'te' ? `ఆర్డర్ ${order.id} నవీకరించబడింది` : `Order ${order.id} updated`,
        lang === 'te' ? `స్థితి: ${statusText(nextStatus)}` : `Status: ${statusText(nextStatus)}`,
        'success',
      )
    },
    [openOtpDialog, updateOrderStatus, lang, statusText],
  )

  const handleVerifyOtp = useCallback(() => {
    if (!otpOrder) return
    const expected = otpValues[otpOrder.id] ?? getOrCreateOtp(otpOrder.id)
    if (otpInput.trim() !== expected) {
      setOtpError(lang === 'te' ? 'OTP సరిపోలలేదు. మళ్లీ ప్రయత్నించండి.' : 'OTP did not match. Please try again.')
      return
    }
    updateOrderStatus(otpOrder.id, 'DELIVERED')
    notify(
      lang === 'te' ? `ఆర్డర్ ${otpOrder.id} డెలివరీ అయ్యింది` : `Order ${otpOrder.id} delivered`,
      lang === 'te' ? 'డెలివరీ OTP ధృవీకరించబడింది.' : 'Delivery OTP verified successfully.',
      'success',
    )
    setOtpOrderId(null)
    setOtpInput('')
    setOtpError(null)
  }, [otpOrder, otpValues, otpInput, updateOrderStatus, lang, getOrCreateOtp])

  const getStatusLabel = useCallback(
    (status: OrderStatus): string => {
      const keys: Record<OrderStatus, Parameters<typeof t>[0]> = {
        PENDING: 'statusPending',
        CONFIRMED: 'statusConfirmed',
        DISPATCHED: 'statusDispatched',
        DELIVERED: 'statusDelivered',
        CANCELLED: 'statusCancelled',
      }
      return t(keys[status])
    },
    [t],
  )

  const getStatusLabelEn = (status: OrderStatus): string => {
    const map: Record<OrderStatus, string> = {
      PENDING: 'Pending',
      CONFIRMED: 'Confirmed',
      DISPATCHED: 'Shipped',
      DELIVERED: 'Delivered',
      CANCELLED: 'Cancelled',
    }
    return map[status]
  }

  const handlePrintInvoice = useCallback(
    (order: Order) => {
      const items = Array.isArray(order.items) ? order.items : []
      const farmerName = user?.name || seedFarmer.name
      const buyerName = order.buyer?.name || order.buyerId || '—'
      const address = order.shippingAddress
      const addressText = address
        ? [address.street, address.city, address.state, address.zipCode].filter(Boolean).join(', ') || '—'
        : '—'
      const rows = items
        .map((item: any) => {
          const qty = Number(item.quantity) || 0
          const price = Number(item.price) || 0
          return `<tr>
            <td>${escapeHtml(String(item.product?.name ?? item.productId ?? ''))}</td>
            <td style="text-align:center">${qty}</td>
            <td style="text-align:right">₹${price.toFixed(2)}</td>
            <td style="text-align:right">₹${(qty * price).toFixed(2)}</td>
          </tr>`
        })
        .join('')
      const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Invoice ${escapeHtml(order.id)}</title>
<style>
  body { font-family: Arial, "Noto Sans Telugu", sans-serif; color: #111827; padding: 32px; }
  h1 { color: #15803d; margin: 0 0 4px; font-size: 22px; }
  .sub { color: #6b7280; font-size: 12px; margin: 0 0 20px; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; font-size: 13px; margin-bottom: 20px; }
  .meta p { margin: 2px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 12px; }
  th, td { border: 1px solid #d1d5db; padding: 8px; }
  th { background: #f0fdf4; text-align: left; }
  tfoot td { font-weight: bold; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; background: #dcfce7; color: #166534; font-size: 12px; font-weight: bold; }
  .footer { margin-top: 28px; font-size: 11px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 12px; }
  @media print { body { padding: 12px; } }
</style>
</head>
<body>
  <h1>FreshFarm — Tax Invoice / పన్ను బిల్లు</h1>
  <p class="sub">Local Farmer Marketplace / స్థానిక రైతు మార్కెట్‌ప్లేస్</p>
  <div class="meta">
    <div>
      <p><strong>Invoice No / బిల్లు నం:</strong> INV-${escapeHtml(order.id)}</p>
      <p><strong>Order ID / ఆర్డర్ ID:</strong> ${escapeHtml(order.id)}</p>
      <p><strong>Date / తేదీ:</strong> ${escapeHtml(
        new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      )}</p>
      <p><strong>Status / స్థితి:</strong> <span class="badge">${escapeHtml(getStatusLabelEn(order.status))} / ${escapeHtml(
        getStatusLabel(order.status),
      )}</span></p>
    </div>
    <div>
      <p><strong>Farmer / రైతు:</strong> ${escapeHtml(farmerName)}</p>
      <p><strong>Buyer / కొనుగోలుదారు:</strong> ${escapeHtml(buyerName)}</p>
      <p><strong>Delivery Address / డెలివరీ చిరునామా:</strong> ${escapeHtml(addressText)}</p>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Item / వస్తువు</th>
        <th style="text-align:center">Qty / పరిమాణం</th>
        <th style="text-align:right">Price / ధర</th>
        <th style="text-align:right">Amount / మొత్తం</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr>
        <td colspan="3" style="text-align:right">Total / మొత్తం</td>
        <td style="text-align:right">₹${(Number(order.totalAmount) || 0).toFixed(2)}</td>
      </tr>
    </tfoot>
  </table>
  <p class="footer">This is a computer-generated test invoice from FreshFarm. / ఇది ఫ్రెష్‌ఫార్మ్ నుండి కంప్యూటర్‌తో తయారు చేసిన పరీక్ష బిల్లు.</p>
  <script>window.onload = function () { window.focus(); window.print(); };</script>
</body>
</html>`
      const printWindow = window.open('', '_blank', 'width=860,height=920')
      if (!printWindow) {
        notify(
          lang === 'te' ? 'పాపప్ నిలిపివేయబడింది' : 'Popup blocked',
          lang === 'te' ? 'బిల్లు తెరవడానికి పాపప్‌లను అనుమతించండి.' : 'Allow popups to open the invoice.',
          'warning',
        )
        return
      }
      printWindow.document.open()
      printWindow.document.write(html)
      printWindow.document.close()
    },
    [user?.name, lang, getStatusLabel],
  )

  const getShareMessage = useCallback(
    (order: Order): string => {
      const enStatus = getStatusLabelEn(order.status)
      const teStatus = getStatusLabel(order.status)
      const total = Number(order.totalAmount) || 0
      return lang === 'te'
        ? `ఫ్రెష్‌ఫార్మ్ ఆర్డర్ ${order.id}\nస్థితి: ${teStatus} (${enStatus})\nమొత్తం: ₹${total.toFixed(2)}\nధన్యవాదాలు!`
        : `FreshFarm Order ${order.id}\nStatus: ${enStatus} / ${teStatus}\nTotal: ₹${total.toFixed(2)}\nThank you!`
    },
    [lang, getStatusLabel],
  )

  const statusColumns = useMemo(
    () => [
      { status: 'PENDING' as const, label: t('newOrders'), icon: <Clock className="h-5 w-5" /> },
      { status: 'CONFIRMED' as const, label: t('statusConfirmed'), icon: <Package className="h-5 w-5" /> },
      { status: 'DISPATCHED' as const, label: t('shipped'), icon: <Truck className="h-5 w-5" /> },
      { status: 'DELIVERED' as const, label: t('delivered'), icon: <CheckCircle className="h-5 w-5" /> },
    ],
    [t],
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">{t('orderManagement')}</h1>
          <p className="text-muted-foreground">{t('manageAndFulfillOrders')}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setReloadKey((k) => k + 1)}
          disabled={remoteLoading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${remoteLoading ? 'animate-spin' : ''}`} />
          {lang === 'te' ? 'రిఫ్రెష్' : 'Refresh'}
        </Button>
      </div>
      {remoteLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {lang === 'te' ? 'ఆర్డర్లు లోడ్ అవుతున్నాయి...' : 'Loading orders...'}
        </div>
      )}
      {!remoteLoading && remoteError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-3 flex-wrap">
          <span>{remoteError}</span>
          <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
            {lang === 'te' ? 'మళ్లీ ప్రయత్నించండి' : 'Try again'}
          </Button>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statusColumns.map((col) => {
          const columnOrders = myOrders.filter((o: any) => o?.status === col.status)
          return (
            <div key={col.status} className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-2">
                  {col.icon}
                  <span className="font-semibold">{col.label}</span>
                </div>
                <Badge>{columnOrders.length}</Badge>
              </div>
              <div className="space-y-2">
                {columnOrders.map((order: any) => {
                  const itemCount = Array.isArray(order?.items) ? order.items.length : 0
                  const action = getNextAction(order?.status, Boolean(order?.isRemote))
                  const message = encodeURIComponent(getShareMessage(order))
                  const canTrack = order?.status === 'DISPATCHED' || order?.status === 'DELIVERED'
                  const canCancel = order?.status === 'PENDING' || order?.status === 'CONFIRMED'
                  return (
                    <Card
                      key={order?.id}
                      role="button"
                      tabIndex={0}
                      className="cursor-pointer hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-green-500 active:scale-[0.99]"
                      onClick={() => setSelectedOrderId(order?.id ?? null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedOrderId(order?.id ?? null)
                        }
                      }}
                    >
                      <CardContent className="p-3">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-medium">{order?.id ?? ''}</span>
                          <span className="text-sm font-bold">{formatCurrency(order?.totalAmount ?? 0)}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{order?.buyer?.name ?? t('customer')}</p>
                        {order?.isRemote && order?.cropName && (
                          <p className="text-sm font-medium mt-1">{order.cropName}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          {itemCount} {t('itemQuantity')}
                        </p>
                        {action && (
                          <Button
                            size="sm"
                            className="mt-3 w-full"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleAction(order, action.nextStatus)
                            }}
                          >
                            {action.label}
                          </Button>
                        )}
                        {canCancel && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="mt-2 w-full text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleAction(order, 'CANCELLED')
                            }}
                          >
                            {t('cancel')}
                          </Button>
                        )}
                        <div className={`mt-2 grid gap-1.5 ${canTrack ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'}`}>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="px-1.5 text-[11px]"
                            title={lang === 'te' ? 'బిల్లు డౌన్‌లోడ్ / ప్రింట్' : 'Download / Print Invoice'}
                            onClick={(e) => {
                              e.stopPropagation()
                              handlePrintInvoice(order)
                            }}
                          >
                            <FileText className="h-3.5 w-3.5 mr-1 shrink-0" />
                            <span className="truncate">{lang === 'te' ? 'బిల్లు' : 'Invoice'}</span>
                          </Button>
                          <a
                            href={`https://wa.me/?text=${message}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title={lang === 'te' ? 'వాట్సాప్ అప్‌డేట్' : 'Send WhatsApp Update'}
                            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-2 sm:px-1.5 h-10 sm:h-9 text-xs sm:text-[11px] font-medium hover:bg-accent hover:text-accent-foreground"
                          >
                            <MessageCircle className="h-3.5 w-3.5 mr-1 shrink-0 text-green-600" />
                            <span className="truncate">WhatsApp</span>
                          </a>
                          <a
                            href={`sms:?body=${message}`}
                            onClick={(e) => e.stopPropagation()}
                            title={lang === 'te' ? 'SMS అప్‌డేట్' : 'Send SMS Update'}
                            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-2 sm:px-1.5 h-10 sm:h-9 text-xs sm:text-[11px] font-medium hover:bg-accent hover:text-accent-foreground"
                          >
                            <Smartphone className="h-3.5 w-3.5 mr-1 shrink-0 text-blue-600" />
                            <span className="truncate">SMS</span>
                          </a>
                          {canTrack && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="px-1.5 text-[11px]"
                              title={lang === 'te' ? 'ట్రాక్ మ్యాప్' : 'Track Map'}
                              onClick={(e) => {
                                e.stopPropagation()
                                setMapOrderId(order?.id ?? null)
                              }}
                            >
                              <MapPin className="h-3.5 w-3.5 mr-1 shrink-0 text-emerald-600" />
                              <span className="truncate">{lang === 'te' ? 'మ్యాప్' : 'Track Map'}</span>
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
                {columnOrders.length === 0 && (
                  <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                    {lang === 'te' ? 'ఆర్డర్లు ఏమీ లేవు' : 'No orders'}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Order details dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrderId(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          {selectedOrder && (() => {
            const action = getNextAction(selectedOrder.status, Boolean((selectedOrder as RemoteOrder).isRemote))
            const items = Array.isArray(selectedOrder.items) ? selectedOrder.items : []
            const address = selectedOrder.shippingAddress
            const message = encodeURIComponent(getShareMessage(selectedOrder))
            const canCancelSelected = selectedOrder.status === 'PENDING' || selectedOrder.status === 'CONFIRMED'
            return (
              <>
                <DialogHeader>
                  <DialogTitle>
                    {t('orderDetails')} — {selectedOrder.id}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge>{getStatusLabel(selectedOrder.status)}</Badge>
                    <span className="font-bold">{formatCurrency(selectedOrder.totalAmount ?? 0)}</span>
                  </div>

                  <div className="text-sm">
                    <span className="text-muted-foreground">{lang === 'te' ? 'కొనుగోలుదారు' : 'Buyer'}: </span>
                    <span className="font-medium">{selectedOrder.buyer?.name || '—'}</span>
                    {selectedOrder.buyer?.phone && (
                      <span className="text-muted-foreground"> • {selectedOrder.buyer.phone}</span>
                    )}
                  </div>
                  {(() => {
                    const phone = selectedOrder.buyer?.phone
                    const cropLabel = (selectedOrder as RemoteOrder).cropName || items[0]?.product?.name || 'Crop'
                    const qty = items[0]?.quantity ?? 0
                    const contactMessage =
                      lang === 'te'
                        ? `నమస్కారం, మీ ఆర్డర్ #${selectedOrder.id} — ${cropLabel} (${qty} కిలోలు) గురించి వివరాలు.`
                        : `Hello, details about your order #${selectedOrder.id} for ${cropLabel} (${qty} kg).`
                    const whatsappUrl = buildWhatsAppUrl(phone, contactMessage)
                    const callUrl = buildTelUrl(phone)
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

                  <div>
                    <p className="text-sm font-semibold mb-1">{t('items')}</p>
                    <div className="space-y-1">
                      {items.map((item: any) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span>
                            {item.product?.name ?? item.productId} × {item.quantity}
                          </span>
                          <span>{formatCurrency((item.price ?? 0) * (item.quantity ?? 0))}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold mb-1 flex items-center gap-1">
                      <MapPin className="h-4 w-4" /> {t('deliveryAddress')}
                    </p>
                    {address ? (
                      <p className="text-sm text-muted-foreground">
                        {[address.street, address.city, address.state, address.zipCode].filter(Boolean).join(', ') || '—'}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">—</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => handlePrintInvoice(selectedOrder)}>
                      <FileText className="h-4 w-4 mr-1" />
                      {lang === 'te' ? 'బిల్లు ప్రింట్' : 'Print Invoice'}
                    </Button>
                    <a
                      href={`https://wa.me/?text=${message}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-md border border-input bg-background px-3 h-9 text-sm font-medium hover:bg-accent"
                    >
                      <MessageCircle className="h-4 w-4 mr-1 text-green-600" />
                      WhatsApp
                    </a>
                    <a
                      href={`sms:?body=${message}`}
                      className="inline-flex items-center rounded-md border border-input bg-background px-3 h-9 text-sm font-medium hover:bg-accent"
                    >
                      <Smartphone className="h-4 w-4 mr-1 text-blue-600" />
                      SMS
                    </a>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setSelectedOrderId(null)}>
                      {t('close')}
                    </Button>
                    {canCancelSelected && (
                      <Button
                        variant="outline"
                        className="text-red-600 border-red-200 hover:bg-red-50"
                        onClick={async () => {
                          await handleAction(selectedOrder, 'CANCELLED')
                          setSelectedOrderId(null)
                        }}
                      >
                        {t('cancel')}
                      </Button>
                    )}
                    {action && (
                      <Button
                        onClick={async () => {
                          await handleAction(selectedOrder, action.nextStatus)
                          if (action.nextStatus !== 'DELIVERED' || Boolean((selectedOrder as RemoteOrder).isRemote)) {
                            setSelectedOrderId(null)
                          }
                        }}
                      >
                        {action.label}
                      </Button>
                    )}
                  </div>
                </div>
              </>
            )
          })()}
        </DialogContent>
      </Dialog>

      {/* Delivery OTP dialog */}
      <Dialog
        open={!!otpOrder}
        onOpenChange={(open) => {
          if (!open) {
            setOtpOrderId(null)
            setOtpInput('')
            setOtpError(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-green-600" />
              {lang === 'te' ? 'డెలివరీ OTP ధృవీకరణ' : 'Delivery OTP Verification'}
            </DialogTitle>
            <DialogDescription>
              {lang === 'te'
                ? 'ఆర్డర్ డెలివరీ అయిందని నిర్ధారించడానికి 4 అంకెల OTP నమోదు చేయండి.'
                : 'Enter the 4-digit OTP to confirm this order was delivered.'}
            </DialogDescription>
          </DialogHeader>
          {otpOrder && (
            <div className="space-y-4 mt-2">
              <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-center">
                <p className="text-xs font-medium text-green-700 uppercase tracking-wide">
                  {lang === 'te' ? 'టెస్ట్ OTP (డెమో కోసం చూపబడింది)' : 'Mock / Test OTP (shown for demo)'}
                </p>
                <p className="text-3xl font-bold tracking-[0.35em] text-green-800 mt-1">
                  {otpValues[otpOrder.id] ?? '----'}
                </p>
                <p className="text-xs text-green-700 mt-1">
                  {lang === 'te' ? `ఆర్డర్ ${otpOrder.id}` : `Order ${otpOrder.id}`}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="deliveryOtp">
                  {lang === 'te' ? '4 అంకెల OTP' : '4-digit OTP'}
                </Label>
                <Input
                  id="deliveryOtp"
                  inputMode="numeric"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => {
                    setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                    setOtpError(null)
                  }}
                  placeholder="••••"
                  className="text-center text-xl tracking-[0.5em]"
                />
                {otpError && <p className="text-sm text-red-600">{otpError}</p>}
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setOtpOrderId(null)
                    setOtpInput('')
                    setOtpError(null)
                  }}
                >
                  {t('cancel')}
                </Button>
                <Button
                  onClick={handleVerifyOtp}
                  disabled={otpInput.length !== 4}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  {lang === 'te' ? 'OTP ధృవీకరించి డెలివరీ పూర్తి చేయండి' : 'Verify & Mark Delivered'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <OrderRouteMap
        order={mapOrder}
        open={!!mapOrder}
        onOpenChange={(open) => !open && setMapOrderId(null)}
      />
    </div>
  )
}
