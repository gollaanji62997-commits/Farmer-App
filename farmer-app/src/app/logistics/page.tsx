'use client'

import { useEffect, useState } from 'react'
import { Truck, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

type Shipment = { id: string; driver_name?: string; driver_phone?: string; vehicle_type?: string; pickup_location?: string; drop_location?: string; status: string; created_at: string }

export default function LogisticsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('logistics_shipments').select('*').order('created_at', { ascending: false })
        setShipments(Array.isArray(data) ? (data as Shipment[]) : [])
      } else {
        const raw = localStorage.getItem('freshfarm_logistics_bookings')
        const parsed = raw ? JSON.parse(raw) : []
        setShipments((Array.isArray(parsed) ? parsed : []).map((b: any) => ({ id: b.id, driver_name: b.driver_name, driver_phone: b.driver_phone, vehicle_type: b.vehicle_type, pickup_location: `${b.pickup_village}, ${b.pickup_district}`, drop_location: b.destination_mandi, status: b.status || 'booked', created_at: b.created_at })))
      }
    } catch {
      setShipments([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const updateStatus = async (id: string, status: string) => {
    try {
      if (isSupabaseConfigured) await supabase.from('logistics_shipments').update({ status, updated_at: new Date().toISOString() }).eq('id', id)
    } catch {}
    setShipments((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)))
  }

  return (
    <div className="min-h-screen bg-[#F7FAF7] pb-24">
      <header className="mx-auto w-full max-w-3xl px-4 pt-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm"><Truck className="h-5 w-5" /></span>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-gray-900">Logistics Tracking</h1>
            <p className="text-[11px] text-gray-500">లాజిస్టిక్స్ ట్రాకింగ్</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 space-y-3">
        {loading && <p className="text-sm text-gray-500">Loading shipments...</p>}
        {!loading && shipments.length === 0 && <Card className="p-6 text-center text-sm text-gray-500">No shipments. Book one at /logistics/book.</Card>}
        {shipments.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-gray-900">{s.vehicle_type || 'Vehicle'} · {s.id}</p>
                <p className="text-xs text-gray-500">Driver: {s.driver_name || '-'} {s.driver_phone ? `· ${s.driver_phone}` : ''}</p>
                <p className="text-xs text-gray-600">Pickup: {s.pickup_location || '-'}</p>
                <p className="text-xs text-gray-600">Drop: {s.drop_location || '-'}</p>
              </div>
              <Badge>{s.status}</Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {['pending', 'assigned', 'picked_up', 'in_transit', 'delivered'].map((st) => (
                <button key={st} onClick={() => updateStatus(s.id, st)} className={`text-[10px] px-2 py-1 rounded-full border ${s.status === st ? 'bg-emerald-600 text-white border-emerald-600' : 'border-gray-200 text-gray-600'}`}>{st}</button>
              ))}
            </div>
          </Card>
        ))}
        <div className="text-center">
          <Button onClick={() => (window.location.href = '/logistics/book')}>Book Transport</Button>
        </div>
      </main>
    </div>
  )
}
