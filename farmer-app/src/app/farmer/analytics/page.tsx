'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DollarSign, TrendingUp, Package, Star, Volume2, Download, Printer } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { useI18nStore } from '@/stores/i18n-store'
import { useAuthStore } from '@/stores/auth-store'
import { fetchOrdersForFarmer, type RemoteOrder } from '@/lib/orders'
import { fetchFarmerReviewStats } from '@/lib/reviews'
import { useTeluguSpeech } from '@/hooks/useTeluguSpeech'
import { notify } from '@/lib/notify'
import { OrderStatus } from '@/types'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts'

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: '#f59e0b',
  CONFIRMED: '#3b82f6',
  DISPATCHED: '#8b5cf6',
  DELIVERED: '#22c55e',
  CANCELLED: '#ef4444',
}

function csvCell(value: string | number): string {
  const text = String(value)
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export default function FarmerAnalyticsPage() {
  const { lang } = useI18nStore()
  const { speakTelugu } = useTeluguSpeech()
  const { user } = useAuthStore()
  const [orders, setOrders] = useState<RemoteOrder[]>([])
  const [avgRating, setAvgRating] = useState(0)

  useEffect(() => {
    let active = true
    const load = async () => {
      if (!user?.id) {
        setOrders([])
        setAvgRating(0)
        return
      }
      try {
        const [list, stats] = await Promise.all([
          fetchOrdersForFarmer(user.id),
          fetchFarmerReviewStats(user.id),
        ])
        if (!active) return
        setOrders(list)
        setAvgRating(stats.average)
      } catch (err) {
        console.error('Farmer analytics load error:', err)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [user?.id])

  const myOrders = orders

  const metrics = useMemo(() => {
    const validOrders = myOrders.filter((o: any) => o?.status !== 'CANCELLED')
    const totalRevenue = validOrders.reduce((sum: number, o: any) => sum + (Number(o?.totalAmount) || 0), 0)
    const totalOrders = validOrders.length
    const avgOrder = totalOrders > 0 ? totalRevenue / totalOrders : 0

    const statusCounts: Record<OrderStatus, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      DISPATCHED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    }
    myOrders.forEach((o: any) => {
      const status = o?.status as OrderStatus
      if (status && status in statusCounts) statusCounts[status] += 1
    })

    const productMap = new Map<string, { name: string; qty: number; revenue: number }>()
    validOrders.forEach((o: any) => {
      const items = Array.isArray(o?.items) ? o.items : []
      items.forEach((item: any) => {
        const key = item?.productId || item?.product?.name || 'unknown'
        const name = item?.product?.name || item?.productId || (lang === 'te' ? 'ఉత్పత్తి' : 'Product')
        const qty = Number(item?.quantity) || 0
        const revenue = qty * (Number(item?.price) || 0)
        const existing = productMap.get(key)
        if (existing) {
          existing.qty += qty
          existing.revenue += revenue
        } else {
          productMap.set(key, { name, qty, revenue })
        }
      })
    })
    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6)

    // Last 6 months breakdown
    const now = new Date()
    const monthly: { key: string; name: string; sales: number; orders: number }[] = []
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      monthly.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        name: d.toLocaleDateString('en-IN', { month: 'short' }),
        sales: 0,
        orders: 0,
      })
    }
    validOrders.forEach((o: any) => {
      const created = new Date(o?.createdAt)
      if (isNaN(created.getTime())) return
      const key = `${created.getFullYear()}-${created.getMonth()}`
      const bucket = monthly.find((m) => m.key === key)
      if (bucket) {
        bucket.sales += Number(o?.totalAmount) || 0
        bucket.orders += 1
      }
    })

    const statusData = (Object.keys(statusCounts) as OrderStatus[])
      .filter((s) => statusCounts[s] > 0)
      .map((s) => ({ name: s, value: statusCounts[s], color: STATUS_COLORS[s] }))

    return { totalRevenue, totalOrders, avgOrder, statusCounts, topProducts, monthly, statusData, avgRating }
  }, [myOrders, lang, avgRating])

  const statusLabels: Record<OrderStatus, string> = {
    PENDING: lang === 'te' ? 'కొత్త ఆర్డర్లు' : 'Pending',
    CONFIRMED: lang === 'te' ? 'ధృవీకరించబడింది' : 'Confirmed',
    DISPATCHED: lang === 'te' ? 'పంపిణీ అయ్యింది' : 'Shipped',
    DELIVERED: lang === 'te' ? 'డెలివరీ అయ్యింది' : 'Delivered',
    CANCELLED: lang === 'te' ? 'రద్దు చేయబడింది' : 'Cancelled',
  }

  const handleExportCsv = () => {
    const header = ['Order ID', 'Buyer', 'Status', 'Items', 'Total (INR)', 'Date']
    const rows = myOrders.map((o: any) => {
      const created = new Date(o?.createdAt)
      return [
        csvCell(o?.id ?? ''),
        csvCell(o?.buyer?.name ?? o?.buyerId ?? ''),
        csvCell(o?.status ?? ''),
        csvCell(Array.isArray(o?.items) ? o.items.length : 0),
        csvCell(Number(o?.totalAmount) || 0),
        csvCell(isNaN(created.getTime()) ? '' : created.toLocaleDateString('en-IN')),
      ]
    })
    const csv = [header.join(','), ...rows.map((r: string[]) => r.join(','))].join('\n')
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `freshfarm_report_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    notify(
      lang === 'te' ? 'CSV ఎగుమతి పూర్తయింది' : 'CSV exported',
      lang === 'te' ? 'నివేదిక ఫైల్ డౌన్‌లోడ్ అయింది.' : 'The report file was downloaded.',
      'success',
    )
  }

  const handlePrintReport = () => {
    const farmerName = user?.name || 'Farmer'
    const statusRows = (Object.keys(metrics.statusCounts) as OrderStatus[])
      .map(
        (s) =>
          `<tr><td>${escapeHtml(statusLabels[s])} (${s})</td><td style="text-align:right">${metrics.statusCounts[s]}</td></tr>`,
      )
      .join('')
    const productRows = metrics.topProducts
      .map(
        (p) =>
          `<tr><td>${escapeHtml(p.name)}</td><td style="text-align:right">${p.qty}</td><td style="text-align:right">₹${p.revenue.toFixed(2)}</td></tr>`,
      )
      .join('')
    const monthlyRows = metrics.monthly
      .map(
        (m) =>
          `<tr><td>${escapeHtml(m.name)}</td><td style="text-align:right">${m.orders}</td><td style="text-align:right">₹${m.sales.toFixed(2)}</td></tr>`,
      )
      .join('')
    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>FreshFarm Report</title>
<style>
  body { font-family: Arial, "Noto Sans Telugu", sans-serif; color: #111827; padding: 28px; }
  h1 { color: #15803d; font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 22px 0 8px; color: #166534; }
  .sub { color: #6b7280; font-size: 12px; margin-bottom: 18px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { border: 1px solid #d1d5db; padding: 7px 9px; text-align: left; }
  th { background: #f0fdf4; }
  .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; font-size: 13px; }
  .card { border: 1px solid #d1d5db; border-radius: 8px; padding: 10px; }
  .card strong { display: block; font-size: 18px; margin-top: 4px; color: #166534; }
  .footer { margin-top: 24px; font-size: 11px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 10px; }
  @media print { body { padding: 10px; } }
</style>
</head>
<body>
  <h1>FreshFarm — Farmer Report / రైతు నివేదిక</h1>
  <p class="sub">${escapeHtml(farmerName)} • ${escapeHtml(new Date().toLocaleString('en-IN'))}</p>
  <div class="cards">
    <div class="card">Total Revenue / మొత్తం రాబడి<strong>₹${metrics.totalRevenue.toFixed(2)}</strong></div>
    <div class="card">Total Orders / మొత్తం ఆర్డర్లు<strong>${metrics.totalOrders}</strong></div>
    <div class="card">Avg. Order / సరాసరి ఆర్డర్<strong>₹${metrics.avgOrder.toFixed(2)}</strong></div>
    <div class="card">Delivered / డెలివరీ<strong>${metrics.statusCounts.DELIVERED}</strong></div>
  </div>
  <h2>Orders by Status / స్థితి వారీగా ఆర్డర్లు</h2>
  <table><thead><tr><th>Status / స్థితి</th><th style="text-align:right">Count / సంఖ్య</th></tr></thead><tbody>${statusRows}</tbody></table>
  <h2>Top Selling Products / ఎక్కువ అమ్ముడైన ఉత్పత్తులు</h2>
  <table><thead><tr><th>Product / ఉత్పత్తి</th><th style="text-align:right">Qty / పరిమాణం</th><th style="text-align:right">Revenue / రాబడి</th></tr></thead><tbody>${
    productRows || '<tr><td colspan="3">No sales yet / ఇంకా అమ్మకాలు లేవు</td></tr>'
  }</tbody></table>
  <h2>Monthly Breakdown / నెలవారీ వివరాలు</h2>
  <table><thead><tr><th>Month / నెల</th><th style="text-align:right">Orders / ఆర్డర్లు</th><th style="text-align:right">Revenue / రాబడి</th></tr></thead><tbody>${monthlyRows}</tbody></table>
  <p class="footer">Generated by FreshFarm Reports. / ఫ్రెష్‌ఫార్మ్ నివేదికల ద్వారా తయారు చేయబడింది.</p>
  <script>window.onload = function () { window.focus(); window.print(); };</script>
</body>
</html>`
    const printWindow = window.open('', '_blank', 'width=860,height=920')
    if (!printWindow) {
      notify(
        lang === 'te' ? 'పాపప్ నిలిపివేయబడింది' : 'Popup blocked',
        lang === 'te' ? 'నివేదిక తెరవడానికి పాపప్‌లను అనుమతించండి.' : 'Allow popups to open the report.',
        'warning',
      )
      return
    }
    printWindow.document.open()
    printWindow.document.write(html)
    printWindow.document.close()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            {lang === 'te' ? 'నివేదికలు & విశ్లేషణ' : 'Reports & Analytics'}
            <button
              type="button"
              onClick={() =>
                speakTelugu(
                  lang === 'te'
                    ? 'మీ పనితీరు మరియు వృద్ధిని ట్రాక్ చేయండి.'
                    : 'Track your performance and growth.',
                )
              }
              className="p-1 rounded hover:bg-gray-100 transition-colors"
              aria-label="వినండి"
              title="వినండి"
            >
              <Volume2 className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            </button>
          </h1>
          <p className="text-muted-foreground">
            {lang === 'te'
              ? 'మీ నిజమైన ఆర్డర్లు మరియు చెల్లింపుల నుండి లెక్కించిన గణాంకాలు'
              : 'Live metrics calculated from your real orders and payments'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4 mr-2" />
            {lang === 'te' ? 'CSV ఎగుమతి' : 'Export CSV'}
          </Button>
          <Button onClick={handlePrintReport} className="bg-farmer-600 hover:bg-farmer-700 text-white">
            <Printer className="h-4 w-4 mr-2" />
            {lang === 'te' ? 'నివేదిక ప్రింట్' : 'Print Report'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <DollarSign className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">
                  {lang === 'te' ? 'మొత్తం రాబడి' : 'Total Revenue'}
                </p>
                <p className="text-2xl font-bold">{formatCurrency(metrics.totalRevenue)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Package className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">
                  {lang === 'te' ? 'మొత్తం ఆర్డర్లు' : 'Total Orders'}
                </p>
                <p className="text-2xl font-bold">{metrics.totalOrders}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground">
                  {lang === 'te' ? 'సరాసరి ఆర్డర్' : 'Avg. Order'}
                </p>
                <p className="text-2xl font-bold">{formatCurrency(metrics.avgOrder)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Star className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="text-sm text-muted-foreground">
                  {lang === 'te' ? 'డెలివరీ అయిన ఆర్డర్లు' : 'Delivered Orders'}
                </p>
                <p className="text-2xl font-bold">{metrics.statusCounts.DELIVERED}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders by status summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {(Object.keys(metrics.statusCounts) as OrderStatus[]).map((status) => (
          <div key={status} className="rounded-xl border bg-white p-3 flex flex-col gap-1">
            <span className="text-xs text-gray-500">{statusLabels[status]}</span>
            <span className="text-xl font-bold" style={{ color: STATUS_COLORS[status] }}>
              {metrics.statusCounts[status]}
            </span>
          </div>
        ))}
      </div>

      <Tabs defaultValue="sales" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sales">{lang === 'te' ? 'నెలవారీ అమ్మకాలు' : 'Monthly Sales'}</TabsTrigger>
          <TabsTrigger value="products">{lang === 'te' ? 'ప్రబల ఉత్పత్తులు' : 'Top Products'}</TabsTrigger>
          <TabsTrigger value="status">{lang === 'te' ? 'ఆర్డర్ స్థితి' : 'Order Status'}</TabsTrigger>
        </TabsList>

        <TabsContent value="sales">
          <Card>
            <CardHeader>
              <CardTitle>{lang === 'te' ? 'చివరి 6 నెలల అమ్మకాలు' : 'Sales — Last 6 Months'}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={metrics.monthly}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="sales" stroke="#16a34a" strokeWidth={2} name="Sales (₹)" />
                  <Line type="monotone" dataKey="orders" stroke="#6366f1" strokeWidth={2} name="Orders" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products">
          <Card>
            <CardHeader>
              <CardTitle>{lang === 'te' ? 'ఎక్కువ అమ్ముడైన ఉత్పత్తులు' : 'Top Selling Products'}</CardTitle>
            </CardHeader>
            <CardContent>
              {metrics.topProducts.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={metrics.topProducts} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={150} />
                    <Tooltip formatter={(value) => formatCurrency(value as number)} />
                    <Bar dataKey="revenue" fill="#16a34a" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-10">
                  {lang === 'te' ? 'ఇంకా అమ్మకాలు లేవు' : 'No sales data yet'}
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="status">
          <Card>
            <CardHeader>
              <CardTitle>{lang === 'te' ? 'స్థితి వారీగా ఆర్డర్లు' : 'Orders by Status'}</CardTitle>
            </CardHeader>
            <CardContent>
              {metrics.statusData.length > 0 ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-8">
                  <div className="w-full max-w-md">
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={metrics.statusData}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                      >
                        {metrics.statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  </div>
                  <div className="space-y-2">
                    {metrics.statusData.map((entry) => (
                      <div key={entry.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                        <span className="text-sm">
                          {statusLabels[entry.name as OrderStatus]}: {entry.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-10">
                  {lang === 'te' ? 'ఆర్డర్లు ఏమీ లేవు' : 'No orders yet'}
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Top products table */}
      {metrics.topProducts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{lang === 'te' ? 'ఉత్పత్తి అమ్మకాల పట్టిక' : 'Product Sales Table'}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-2 text-xs text-gray-500 uppercase">{lang === 'te' ? 'ఉత్పత్తి' : 'Product'}</th>
                    <th className="text-right py-2 px-2 text-xs text-gray-500 uppercase">{lang === 'te' ? 'పరిమాణం' : 'Qty Sold'}</th>
                    <th className="text-right py-2 px-2 text-xs text-gray-500 uppercase">{lang === 'te' ? 'రాబడి' : 'Revenue'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {metrics.topProducts.map((p) => (
                    <tr key={p.name}>
                      <td className="py-2 px-2">{p.name}</td>
                      <td className="py-2 px-2 text-right">{p.qty}</td>
                      <td className="py-2 px-2 text-right font-semibold">{formatCurrency(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
