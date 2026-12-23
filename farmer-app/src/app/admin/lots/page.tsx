'use client'

import { useEffect, useState } from 'react'
import { Package, RefreshCw, Trash2, Star, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

type Lot = { id: string; crop_name: string; farmer_name: string; price_per_kg: number; quantity_kg: number; status?: string; image_url?: string | null }

export default function AdminLotsPage() {
  const [lots, setLots] = useState<Lot[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('harvest_lots').select('*').order('created_at', { ascending: false })
        setLots(Array.isArray(data) ? (data as Lot[]) : [])
      } else {
        setLots([])
      }
    } catch {
      setLots([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const remove = async (id: string) => {
    if (!confirm('Delete this lot?')) return
    try {
      if (isSupabaseConfigured) await supabase.from('harvest_lots').delete().eq('id', id)
    } catch {}
    setLots((prev) => prev.filter((l) => l.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Harvest Lots Moderation</h1>
          <p className="text-muted-foreground">Review and moderate crop listings</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>
      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {!loading && lots.length === 0 && <Card className="p-6 text-center text-sm text-gray-500">No harvest lots.</Card>}
      <div className="space-y-3">
        {lots.map((lot) => (
          <Card key={lot.id}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {lot.image_url ? (
                  <img src={lot.image_url} alt={lot.crop_name} className="h-12 w-12 rounded-lg object-cover border border-gray-200" />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
                    <Package className="h-5 w-5" />
                  </div>
                )}
                <div>
                  <p className="font-semibold">{lot.crop_name}</p>
                  <p className="text-sm text-muted-foreground">by {lot.farmer_name} · ₹{lot.price_per_kg}/kg · {lot.quantity_kg} kg</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline"><Star className="h-4 w-4" /></Button>
                <Button size="sm" variant="outline"><EyeOff className="h-4 w-4" /></Button>
                <Button size="sm" variant="destructive" onClick={() => remove(lot.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
