'use client'

import { useEffect, useState } from 'react'
import { Truck, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

type Shipment = { id: string; driver_name?: string; driver_phone?: string; vehicle_type?: string; status: string; pickup_location?: string; drop_location?: string }

export default function AdminLogisticsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('logistics_shipments').select('*').order('created_at', { ascending: false })
        setShipments(Array.isArray(data) ? (data as Shipment[]) : [])
      } else setShipments([])
    } catch { setShipments([]) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const updateStatus = async (id: string, status: string) => {
    try { if (isSupabaseConfigured) await supabase.from('logistics_shipments').update({ status, updated_at: new Date().toISOString() }).eq('id', id) } catch {}
    setShipments((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Logistics & Fleet Dispatch</h1>
          <p className="text-muted-foreground">Assign drivers and update delivery status</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>
      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {!loading && shipments.length === 0 && <Card className="p-6 text-center text-sm text-gray-500">No shipments.</Card>}
      <div className="space-y-3">
        {shipments.map((s) => (
          <Card key={s.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold">{s.vehicle_type || 'Vehicle'} · {s.id}</p>
                  <p className="text-sm text-muted-foreground">Driver: {s.driver_name || '-'} {s.driver_phone ? `· ${s.driver_phone}` : ''}</p>
                  <p className="text-xs text-gray-600">Pickup: {s.pickup_location || '-'} → Drop: {s.drop_location || '-'}</p>
                </div>
                <Badge>{s.status}</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {['pending', 'assigned', 'picked_up', 'in_transit', 'delivered'].map((st) => (
                  <button key={st} onClick={() => updateStatus(s.id, st)} className={`text-[10px] px-2 py-1 rounded-full border ${s.status === st ? 'bg-emerald-600 text-white border-emerald-600' : 'border-gray-200 text-gray-600'}`}>{st}</button>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
