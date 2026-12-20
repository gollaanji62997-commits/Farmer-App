'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

type Dispute = { id: string; reporter_name?: string; subject?: string; description?: string; status: string }

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('disputes').select('*').order('created_at', { ascending: false })
        setDisputes(Array.isArray(data) ? (data as Dispute[]) : [])
      } else setDisputes([])
    } catch { setDisputes([]) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const resolve = async (id: string) => {
    try { if (isSupabaseConfigured) await supabase.from('disputes').update({ status: 'resolved', updated_at: new Date().toISOString() }).eq('id', id) } catch {}
    setDisputes((prev) => prev.map((d) => (d.id === id ? { ...d, status: 'resolved' } : d)))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Support & Disputes</h1>
          <p className="text-muted-foreground">Resolve farmer/buyer complaints</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>
      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {!loading && disputes.length === 0 && <Card className="p-6 text-center text-sm text-gray-500">No disputes.</Card>}
      <div className="space-y-3">
        {disputes.map((d) => (
          <Card key={d.id}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold">{d.subject || 'Dispute'}</p>
                <p className="text-sm text-muted-foreground">{d.reporter_name || 'Reporter'} · {d.description || ''}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge>{d.status}</Badge>
                {d.status !== 'resolved' && <Button size="sm" onClick={() => resolve(d.id)}>Resolve</Button>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
