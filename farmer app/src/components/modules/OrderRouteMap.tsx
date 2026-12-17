'use client'

import { useMemo } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { MapPin, Package, Store, Truck, Clock } from 'lucide-react'
import { Order } from '@/types'
import { useI18nStore } from '@/stores/i18n-store'
import { seedFarmer } from '@/stores/app-data-store'

interface OrderRouteMapProps {
  order: Order | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function toDate(value: unknown, fallback: Date): Date {
  if (!value) return fallback
  const d = value instanceof Date ? value : new Date(value as string)
  return isNaN(d.getTime()) ? fallback : d
}

function formatDateTime(date: Date): string {
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Cubic Bezier path used by the route visualizer.
const ROUTE = {
  x0: 60,
  y0: 160,
  cx1: 190,
  cy1: 20,
  cx2: 410,
  cy2: 180,
  x3: 540,
  y3: 60,
}

function pointAt(t: number): { x: number; y: number } {
  const mt = 1 - t
  const x =
    mt * mt * mt * ROUTE.x0 +
    3 * mt * mt * t * ROUTE.cx1 +
    3 * mt * t * t * ROUTE.cx2 +
    t * t * t * ROUTE.x3
  const y =
    mt * mt * mt * ROUTE.y0 +
    3 * mt * mt * t * ROUTE.cy1 +
    3 * mt * t * t * ROUTE.cy2 +
    t * t * t * ROUTE.y3
  return { x, y }
}

export default function OrderRouteMap({ order, open, onOpenChange }: OrderRouteMapProps) {
  const lang = useI18nStore((s) => s.lang)

  const info = useMemo(() => {
    if (!order) return null
    const progress =
      order.status === 'DELIVERED' ? 1 : order.status === 'DISPATCHED' ? 0.62 : order.status === 'CONFIRMED' ? 0.25 : 0.08
    const position = pointAt(progress)
    const mid = pointAt(0.5)
    const createdAt = toDate(order.createdAt, new Date())
    const estimated = toDate(order.estimatedDelivery, new Date(createdAt.getTime() + 2 * 24 * 60 * 60 * 1000))
    const deliveredAt = order.deliveredAt ? toDate(order.deliveredAt, estimated) : null
    const originText = seedFarmer.address || 'Krishna District, Andhra Pradesh'
    const address = order.shippingAddress
    const destinationText = address
      ? `${address.street ? `${address.street}, ` : ''}${address.city || ''}${address.state ? `, ${address.state}` : ''}`
      : lang === 'te' ? 'కొనుగోలుదారు చిరునామా' : 'Buyer address'
    const partner = order.deliveryPartner || (lang === 'te' ? 'ఫ్రెష్‌ఫార్మ్ లాజిస్టిక్స్' : 'FreshFarm Logistics')
    return {
      progress,
      position,
      mid,
      createdAt,
      estimated,
      deliveredAt,
      originText,
      destinationText: destinationText || '—',
      partner,
      trackingId: order.trackingId || `TRK-${order.id}`,
    }
  }, [order, lang])

  if (!order || !info) return null

  const isDelivered = order.status === 'DELIVERED'
  const isShipped = order.status === 'DISPATCHED'
  const statusLabel = isDelivered
    ? lang === 'te' ? 'డెలివరీ పూర్తయింది' : 'Delivered'
    : isShipped
    ? lang === 'te' ? 'మార్గంలో ఉంది' : 'In Transit'
    : order.status === 'CONFIRMED'
    ? lang === 'te' ? 'ధృవీకరించబడింది' : 'Confirmed'
    : lang === 'te' ? 'పెండింగ్' : 'Pending'

  const stageIndex = isDelivered ? 3 : isShipped ? 1 : 0
  const stages = [
    { key: 'origin', label: lang === 'te' ? 'ఫార్మ్ మూలం' : 'Farm Origin', icon: Store },
    { key: 'transit', label: lang === 'te' ? 'మార్గంలో' : 'In Transit', icon: Truck },
    { key: 'hub', label: lang === 'te' ? 'డెలివరీ హబ్' : 'Delivery Hub', icon: Package },
    { key: 'destination', label: lang === 'te' ? 'కొనుగోలుదారు గమ్యం' : 'Buyer Destination', icon: MapPin },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-green-600" />
            {lang === 'te' ? `డెలివరీ ట్రాక్ మ్యాప్ — ${order.id}` : `Delivery Track Map — ${order.id}`}
          </DialogTitle>
          <DialogDescription>
            {lang === 'te'
              ? 'ఫార్మ్ నుండి కొనుగోలుదారు గమ్యం వరకు డెలివరీ మార్గం (సిమ్యులేటెడ్ ట్రాకింగ్).'
              : 'Farm to buyer delivery route (simulated local tracking).'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge className={isDelivered ? 'bg-green-100 text-green-800 hover:bg-green-100' : 'bg-blue-100 text-blue-800 hover:bg-blue-100'}>
              {statusLabel}
            </Badge>
            <span className="text-xs text-gray-500 font-mono">{info.trackingId}</span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/70 p-3 overflow-hidden">
            <svg viewBox="0 0 600 220" className="w-full h-auto" role="img" aria-label="Delivery route map">
              <defs>
                <linearGradient id="routeProgress" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#15803d" />
                  <stop offset="100%" stopColor="#0ea5e9" />
                </linearGradient>
                <pattern id="mapGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#dbeafe" strokeWidth="0.8" />
                </pattern>
              </defs>
              <rect x="0" y="0" width="600" height="220" fill="url(#mapGrid)" rx="14" />

              {/* Base route */}
              <path
                d={`M ${ROUTE.x0} ${ROUTE.y0} C ${ROUTE.cx1} ${ROUTE.cy1}, ${ROUTE.cx2} ${ROUTE.cy2}, ${ROUTE.x3} ${ROUTE.y3}`}
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray="2 10"
              />
              {/* Completed progress overlay */}
              <path
                d={`M ${ROUTE.x0} ${ROUTE.y0} C ${ROUTE.cx1} ${ROUTE.cy1}, ${ROUTE.cx2} ${ROUTE.cy2}, ${ROUTE.x3} ${ROUTE.y3}`}
                fill="none"
                stroke="url(#routeProgress)"
                strokeWidth="5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${info.progress * 100} 100`}
              />

              {/* Origin marker */}
              <g>
                <circle cx={ROUTE.x0} cy={ROUTE.y0} r="15" fill="#15803d" />
                <text x={ROUTE.x0} y={ROUTE.y0 + 5} textAnchor="middle" fontSize="14" fill="#ffffff">🌱</text>
                <text x={ROUTE.x0} y={ROUTE.y0 + 38} textAnchor="middle" fontSize="11" fontWeight="700" fill="#166534">
                  {lang === 'te' ? 'ఫార్మ్ మూలం' : 'Farm Origin'}
                </text>
                <text x={ROUTE.x0} y={ROUTE.y0 + 53} textAnchor="middle" fontSize="9.5" fill="#475569">
                  {info.originText.length > 26 ? `${info.originText.slice(0, 26)}…` : info.originText}
                </text>
              </g>

              {/* Transit hub marker */}
              <g>
                <circle cx={info.mid.x} cy={info.mid.y} r="11" fill={info.progress >= 0.5 ? '#0ea5e9' : '#e2e8f0'} />
                <text x={info.mid.x} y={info.mid.y + 4} textAnchor="middle" fontSize="11" fill={info.progress >= 0.5 ? '#ffffff' : '#64748b'}>📦</text>
                <text x={info.mid.x} y={info.mid.y - 20} textAnchor="middle" fontSize="10" fill="#475569">
                  {lang === 'te' ? 'ట్రాన్సిట్ హబ్' : 'Transit Hub'}
                </text>
              </g>

              {/* Buyer destination marker */}
              <g>
                <circle cx={ROUTE.x3} cy={ROUTE.y3} r="15" fill={isDelivered ? '#15803d' : '#0ea5e9'} />
                <text x={ROUTE.x3} y={ROUTE.y3 + 5} textAnchor="middle" fontSize="14" fill="#ffffff">🏠</text>
                <text x={ROUTE.x3} y={ROUTE.y3 - 24} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0c4a6e">
                  {lang === 'te' ? 'కొనుగోలుదారు గమ్యం' : 'Buyer Destination'}
                </text>
                <text x={ROUTE.x3} y={ROUTE.y3 - 10} textAnchor="middle" fontSize="9.5" fill="#475569">
                  {info.destinationText.length > 28 ? `${info.destinationText.slice(0, 28)}…` : info.destinationText}
                </text>
              </g>

              {/* Moving vehicle marker */}
              <g>
                <circle cx={info.position.x} cy={info.position.y} r="16" fill="#ffffff" stroke="#15803d" strokeWidth="2.5" />
                <text x={info.position.x} y={info.position.y + 5} textAnchor="middle" fontSize="15">🚚</text>
              </g>
            </svg>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>{lang === 'te' ? 'డెలివరీ పురోగతి' : 'Delivery progress'}</span>
              <span className="font-semibold">{Math.round(info.progress * 100)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-green-600 to-sky-500 transition-all"
                style={{ width: `${Math.max(4, Math.round(info.progress * 100))}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stages.map((stage, idx) => {
              const done = idx <= stageIndex || (isDelivered && idx === 3)
              const active = !isDelivered && ((isShipped && idx === 1) || (idx === 0 && !isShipped && !isDelivered))
              const Icon = stage.icon
              return (
                <div
                  key={stage.key}
                  className={`rounded-xl border p-2.5 text-center text-[11px] font-medium ${
                    done
                      ? 'border-green-200 bg-green-50 text-green-800'
                      : active
                      ? 'border-sky-200 bg-sky-50 text-sky-800'
                      : 'border-gray-200 bg-gray-50 text-gray-500'
                  }`}
                >
                  <Icon className="mx-auto mb-1 h-4 w-4" />
                  {stage.label}
                </div>
              )
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
              <p className="text-[11px] uppercase tracking-wide text-gray-500 flex items-center gap-1">
                <Store className="h-3.5 w-3.5" /> {lang === 'te' ? 'ఫార్మ్ మూలం' : 'Farm Origin'}
              </p>
              <p className="mt-1 font-medium text-gray-800">{info.originText}</p>
              <p className="text-xs text-gray-500 mt-0.5">{info.partner}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
              <p className="text-[11px] uppercase tracking-wide text-gray-500 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {lang === 'te' ? 'బయ్యర్ గమ్యం' : 'Buyer Destination'}
              </p>
              <p className="mt-1 font-medium text-gray-800">{info.destinationText}</p>
              <p className="text-xs text-gray-500 mt-0.5">{order.buyer?.name || order.buyerId}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
              <p className="text-[11px] uppercase tracking-wide text-gray-500 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {lang === 'te' ? 'అంచనా డెలివరీ సమయం' : 'Estimated Delivery'}
              </p>
              <p className="mt-1 font-medium text-gray-800">
                {isDelivered && info.deliveredAt
                  ? formatDateTime(info.deliveredAt)
                  : formatDateTime(info.estimated)}
              </p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
              <p className="text-[11px] uppercase tracking-wide text-gray-500 flex items-center gap-1">
                <Truck className="h-3.5 w-3.5" /> {lang === 'te' ? 'ట్రాకింగ్ ID' : 'Tracking ID'}
              </p>
              <p className="mt-1 font-medium text-gray-800 font-mono text-xs">{info.trackingId}</p>
            </div>
          </div>

          <p className="text-[11px] text-gray-500">
            {lang === 'te'
              ? 'గమనిక: ఇది స్థానిక సిమ్యులేటెడ్ రూట్ మ్యాప్. నిజమైన GPS లొకేషన్ అవసరం లేదు.'
              : 'Note: this is a local simulated route map. It does not need real GPS tracking.'}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
