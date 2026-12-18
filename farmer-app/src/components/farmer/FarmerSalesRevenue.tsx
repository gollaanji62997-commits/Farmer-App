'use client'

import { useEffect, useMemo, useState, useCallback } from 'react'
import { DollarSign, Package, Clock, CheckCircle, Loader2, RefreshCw, TrendingUp } from 'lucide-react'
import { useI18nStore } from '@/stores/i18n-store'
import { supabase } from '@/lib/supabase'
import { fetchOrdersForFarmer, type RemoteOrder } from '@/lib/orders'
import { formatCurrency } from '@/lib/utils'

export default function FarmerSalesRevenue({ farmerId }: { farmerId?: string }) {
  const lang = useI18nStore((s) => s.lang)
  const [orders, setOrders] = useState<RemoteOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      let id = farmerId
      if (!id) {
        const { data: authData, error: authError } = await supabase.auth.getUser()
        if (authError) console.error('Auth getUser error:', authError)
        id = authData.user?.id
      }
      if (!id) {
        setOrders([])
        return
      }
      const list = await fetchOrdersForFarmer(id)
      setOrders(list)
    } catch (err) {
      console.error('Farmer sales fetch error:', err)
      setError(err instanceof Error ? err.message : 'Could not load sales data')
    } finally {
      setLoading(false)
    }
  }, [farmerId])

  useEffect(() => {
    load()
  }, [load, reloadKey])

  const metrics = useMemo(() => {
    const totalOrders = orders.length
    const pendingOrders = orders.filter((o) => o.status === 'PENDING').length
    const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED').length
    const totalRevenue = orders
      .filter((o) => o.status === 'CONFIRMED' || o.status === 'DELIVERED')
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0)

    const byCrop = new Map<string, number>()
    for (const order of orders) {
      const name = order.cropName || order.items?.[0]?.product?.name || 'Crop'
      byCrop.set(name, (byCrop.get(name) ?? 0) + (Number(order.totalAmount) || 0))
    }
    const cropBreakdown = Array.from(byCrop.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
    const maxCropTotal = cropBreakdown.reduce((max, row) => Math.max(max, row.total), 0)

    return {
      totalOrders,
      pendingOrders,
      deliveredOrders,
      totalRevenue,
      cropBreakdown,
      maxCropTotal,
    }
  }, [orders])

  const cards = [
    {
      label: lang === 'te' ? 'మొత్తం ఆదాయం' : 'Total Revenue',
      value: formatCurrency(metrics.totalRevenue),
      icon: DollarSign,
      accent: 'text-emerald-700 bg-emerald-50 ring-emerald-200',
    },
    {
      label: lang === 'te' ? 'మొత్తం ఆర్డర్లు' : 'Total Orders',
      value: String(metrics.totalOrders),
      icon: Package,
      accent: 'text-blue-700 bg-blue-50 ring-blue-200',
    },
    {
      label: lang === 'te' ? 'పెండింగ్ ఆర్డర్లు' : 'Pending Orders',
      value: String(metrics.pendingOrders),
      icon: Clock,
      accent: 'text-amber-700 bg-amber-50 ring-amber-200',
    },
    {
      label: lang === 'te' ? 'డెలివరీ అయిన ఆర్డర్లు' : 'Delivered Orders',
      value: String(metrics.deliveredOrders),
      icon: CheckCircle,
      accent: 'text-green-700 bg-green-50 ring-green-200',
    },
  ]

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            {lang === 'te' ? 'విక్రయాలు మరియు ఆదాయం' : 'Sales & Revenue'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'te'
              ? 'మీ ఆర్డర్ల ఆదాయం మరియు స్థితి సారాంశం'
              : 'Revenue and order status summary from your orders'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {lang === 'te' ? 'రిఫ్రెష్' : 'Refresh'}
        </button>
      </div>

      {loading && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          {lang === 'te' ? 'విక్రయాలు లోడ్ అవుతున్నాయి...' : 'Loading sales...'}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center justify-between gap-3 flex-wrap">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            {lang === 'te' ? 'మళ్లీ ప్రయత్నించండి' : 'Try again'}
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 ring-1 ring-inset ring-slate-100"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500">{card.label}</span>
                  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ring-1 ring-inset ${card.accent}`}>
                    <card.icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 ring-1 ring-inset ring-slate-100">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              {lang === 'te' ? 'పంట ద్వారా విక్రయాలు' : 'Sales by Crop'}
            </h3>
            {metrics.cropBreakdown.length === 0 ? (
              <p className="text-sm text-slate-500">
                {lang === 'te'
                  ? 'ఇంకా ఆర్డర్లు లేవు. ఆర్డర్లు వచ్చాక విక్రయ వివరాలు ఇక్కడ కనిపిస్తాయి.'
                  : 'No orders yet. Sales details will appear here once orders arrive.'}
              </p>
            ) : (
              <ul className="space-y-3">
                {metrics.cropBreakdown.map((row) => {
                  const width = metrics.maxCropTotal > 0 ? Math.max(4, Math.round((row.total / metrics.maxCropTotal) * 100)) : 0
                  return (
                    <li key={row.name}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                        <span className="font-medium text-slate-700 truncate">{row.name}</span>
                        <span className="font-semibold text-slate-900">{formatCurrency(row.total)}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  )
}
