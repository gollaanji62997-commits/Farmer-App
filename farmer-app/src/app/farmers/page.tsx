'use client'

import { useEffect, useState, useMemo } from 'react'
import { ShieldCheck, Star, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

type Farmer = { id: string; name: string; phone?: string; village?: string; district?: string; kyc_status?: string; kyc_grade?: string; rating?: number }

export default function FarmersPage() {
  const [farmers, setFarmers] = useState<Farmer[]>([])
  const [loading, setLoading] = useState(true)
  const [districtFilter, setDistrictFilter] = useState('all')
  const [query, setQuery] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('profiles').select('*').ilike('role', 'farmer')
        setFarmers(Array.isArray(data) ? (data as Farmer[]) : [])
      } else {
        setFarmers([])
      }
    } catch {
      setFarmers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const districts = useMemo(() => Array.from(new Set(farmers.map((f) => f.district).filter(Boolean))) as string[], [farmers])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return farmers.filter((f) => {
      const matchesQ = !q || (f.name || '').toLowerCase().includes(q) || (f.village || '').toLowerCase().includes(q)
      const matchesD = districtFilter === 'all' || f.district === districtFilter
      return matchesQ && matchesD
    })
  }, [farmers, query, districtFilter])

  return (
    <div className="min-h-screen bg-[#F7FAF7] pb-24">
      <header className="mx-auto w-full max-w-3xl px-4 pt-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm"><ShieldCheck className="h-5 w-5" /></span>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-gray-900">Verified Farmers</h1>
            <p className="text-[11px] text-gray-500">ధృవీకరించిన రైతులు</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 space-y-3">
        <div className="flex gap-2">
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search farmer..." className="flex-1" />
          <Select value={districtFilter} onValueChange={setDistrictFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="District" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Districts</SelectItem>
              {districts.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {loading && <p className="text-sm text-gray-500">Loading farmers...</p>}
        {!loading && filtered.length === 0 && <Card className="p-6 text-center text-sm text-gray-500">No farmers found. (Seed profiles table.)</Card>}
        {filtered.map((f) => (
          <Card key={f.id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-gray-900">{f.name || 'Farmer'}</p>
                <p className="text-xs text-gray-500">{f.village || '-'} {f.district ? `· ${f.district}` : ''}</p>
                <p className="text-xs text-gray-600">{f.phone || '-'}</p>
              </div>
              <div className="text-right">
                <Badge variant={f.kyc_status === 'approved' ? 'success' : 'secondary'}>{f.kyc_status || 'pending'}</Badge>
                <p className="text-xs mt-1 font-semibold">Grade {f.kyc_grade || 'C'}</p>
                <p className="text-xs text-amber-600 flex items-center gap-0.5"><Star className="h-3 w-3 fill-amber-500 text-amber-500" /> {f.rating || 0}</p>
              </div>
            </div>
          </Card>
        ))}
      </main>
    </div>
  )
}
