'use client'

import { useEffect, useState } from 'react'
import { Gavel, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

type Bid = { id: string; lot_title?: string; bid_amount?: number; status: string; buyer_name?: string }

export default function AdminBidsPage() {
  const [bids, setBids] = useState<Bid[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('bids').select('*').order('created_at', { ascending: false })
        setBids(Array.isArray(data) ? (data as Bid[]) : [])
      } else setBids([])
    } catch { setBids([]) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const cancel = async (id: string) => {
    if (!confirm('Cancel this bid?')) return
    try { if (isSupabaseConfigured) await supabase.from('bids').update({ status: 'cancelled' }).eq('id', id) } catch {}
    setBids((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Live Bids Control</h1>
          <p className="text-muted-foreground">Monitor and cancel fraudulent bids</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>
      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {!loading && bids.length === 0 && <Card className="p-6 text-center text-sm text-gray-500">No bids.</Card>}
      <div className="space-y-3">
        {bids.map((b) => (
          <Card key={b.id}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold">{b.lot_title || 'Bid'}</p>
                <p className="text-sm text-muted-foreground">{b.buyer_name || 'Buyer'} · ₹{b.bid_amount || 0}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge>{b.status}</Badge>
                <Button size="sm" variant="destructive" onClick={() => cancel(b.id)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
