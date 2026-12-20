'use client'

import { useEffect, useState } from 'react'
import { Gavel, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

type Bid = { id: string; lot_title: string; bid_amount: number; status: string; created_at: string; buyer_name?: string }

export default function BidsPage() {
  const [bids, setBids] = useState<Bid[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('bids').select('*').order('created_at', { ascending: false })
        if (Array.isArray(data)) setBids(data as Bid[])
        else setBids([])
      } else {
        const raw = localStorage.getItem('freshfarm_bid_records')
        const parsed = raw ? JSON.parse(raw) : []
        setBids((Array.isArray(parsed) ? parsed : []).map((r: any) => ({ id: r.id, lot_title: r.lotTitle, bid_amount: 0, status: 'open', created_at: r.createdAt })))
      }
    } catch {
      setBids([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const updateStatus = async (id: string, status: string) => {
    try {
      if (isSupabaseConfigured) await supabase.from('bids').update({ status }).eq('id', id)
    } catch {}
    setBids((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)))
  }

  return (
    <div className="min-h-screen bg-[#F7FAF7] pb-24">
      <header className="mx-auto w-full max-w-3xl px-4 pt-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm"><Gavel className="h-5 w-5" /></span>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-gray-900">Live Bids</h1>
            <p className="text-[11px] text-gray-500">లైవ్ బిడ్‌లు</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 space-y-3">
        {loading && <p className="text-sm text-gray-500">Loading bids...</p>}
        {!loading && bids.length === 0 && <Card className="p-6 text-center text-sm text-gray-500">No open bids.</Card>}
        {bids.map((b) => (
          <Card key={b.id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-gray-900">{b.lot_title || 'Lot'}</p>
                <p className="text-xs text-gray-500">{b.buyer_name || 'Buyer'} · {new Date(b.created_at).toLocaleString()}</p>
                {b.bid_amount ? <p className="text-sm font-semibold text-emerald-700">₹{b.bid_amount}</p> : null}
              </div>
              <Badge variant={b.status === 'accepted' ? 'success' : b.status === 'rejected' ? 'destructive' : 'secondary'}>{b.status}</Badge>
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={() => updateStatus(b.id, 'accepted')}>Accept</Button>
              <Button size="sm" variant="outline" onClick={() => updateStatus(b.id, 'rejected')}>Reject</Button>
              <Button size="sm" variant="outline" onClick={() => updateStatus(b.id, 'countered')}>Counter</Button>
            </div>
          </Card>
        ))}
      </main>
    </div>
  )
}
