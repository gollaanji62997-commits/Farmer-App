'use client'

import { useEffect, useState } from 'react'
import { FileText, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

type Order = { id: string; buyer_name?: string; farmer_name?: string; crop_name?: string; quantity_kg?: number; total_amount?: number; status: string; payment_mode?: string; delivery_partner?: string; tracking_id?: string; created_at: string }

const STATUSES = ['PENDING', 'CONFIRMED', 'DISPATCHED', 'DELIVERED', 'CANCELLED']

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Order | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      let loaded: Order[] = []
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('orders').select('*').order('created_at', { ascending: false })
        loaded = Array.isArray(data) ? (data as Order[]) : []
      } else {
        const raw = localStorage.getItem('freshfarm_orders')
        const parsed = raw ? JSON.parse(raw) : []
        loaded = Array.isArray(parsed) ? parsed : []
      }
      if (loaded.length === 0) {
        loaded = [
          { id: 'sample-tomato-1', buyer_name: 'Ramesh', farmer_name: 'Ramaiah', crop_name: 'Tomato', quantity_kg: 50, total_amount: 1250, status: 'PENDING', payment_mode: 'UPI (Escrow)', delivery_partner: 'Pending', tracking_id: '-', created_at: new Date().toISOString() },
          { id: 'sample-chilli-1', buyer_name: 'Suresh', farmer_name: 'Ramaiah', crop_name: 'Chilli', quantity_kg: 30, total_amount: 2400, status: 'CONFIRMED', payment_mode: 'UPI (Escrow)', delivery_partner: 'Assigned', tracking_id: 'TRK123', created_at: new Date().toISOString() },
        ]
      }
      setOrders(loaded)
    } catch {
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const updateStatus = async (id: string, status: string) => {
    try {
      if (isSupabaseConfigured) await supabase.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', id)
    } catch {}
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)))
  }

  const printInvoice = (order: Order) => {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(`<html><head><title>Invoice ${order.id}</title><style>body{font-family:sans-serif;padding:24px}h1{color:#15803D}table{width:100%;border-collapse:collapse;margin-top:16px}td,th{border:1px solid #ddd;padding:8px}</style></head><body><h1>FreshFarm AI Invoice</h1><p>Order ID: ${order.id}</p><p>Buyer: ${order.buyer_name || '-'}</p><p>Farmer: ${order.farmer_name || '-'}</p><p>Crop: ${order.crop_name || '-'}</p><p>Quantity: ${order.quantity_kg || 0} kg</p><p>Total: ₹${order.total_amount || 0}</p><p>Status: ${order.status}</p><p>Date: ${new Date(order.created_at).toLocaleString()}</p></body></html>`)
    w.document.close()
    w.print()
  }

  return (
    <div className="min-h-screen bg-[#F7FAF7] pb-24">
      <header className="mx-auto w-full max-w-3xl px-4 pt-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm"><FileText className="h-5 w-5" /></span>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-gray-900">My Orders & Invoices</h1>
            <p className="text-[11px] text-gray-500">ఆర్డర్లు & ఇన్వాయిస్‌లు</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>Refresh</Button>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 space-y-3">
        {loading && <p className="text-sm text-gray-500">Loading orders...</p>}
        {!loading && orders.length === 0 && <Card className="p-6 text-center text-sm text-gray-500">No orders yet.</Card>}
        {orders.map((o) => (
          <Card key={o.id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-gray-900">{o.crop_name || 'Order'} · {o.id}</p>
                <p className="text-xs text-gray-500">{o.buyer_name || '-'} → {o.farmer_name || '-'}</p>
                <p className="text-sm font-semibold text-emerald-700">₹{o.total_amount || 0} · {o.quantity_kg || 0} kg</p>
                <p className="text-xs text-gray-600">Payment/Escrow: {o.payment_mode || 'UPI (Escrow)'}</p>
                <p className="text-xs text-gray-600">Delivery: {o.status} {o.delivery_partner ? `· ${o.delivery_partner}` : ''} {o.tracking_id && o.tracking_id !== '-' ? `· ${o.tracking_id}` : ''}</p>
              </div>
              <Badge>{o.status}</Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {STATUSES.map((s) => (
                <button key={s} onClick={() => updateStatus(o.id, s)} className={`text-[10px] px-2 py-1 rounded-full border ${o.status === s ? 'bg-emerald-600 text-white border-emerald-600' : 'border-gray-200 text-gray-600'}`}>{s}</button>
              ))}
            </div>
            <div className="mt-3">
              <Button size="sm" variant="outline" onClick={() => printInvoice(o)}>
                <Printer className="h-3.5 w-3.5 mr-1" /> Download/Print Invoice
              </Button>
            </div>
          </Card>
        ))}
      </main>
    </div>
  )
}
