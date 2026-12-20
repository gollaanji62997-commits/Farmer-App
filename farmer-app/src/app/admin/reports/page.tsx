'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

function downloadCsv(filename: string, rows: any[]) {
  if (!rows.length) { alert('No data'); return }
  const headers = Object.keys(rows[0])
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function AdminReportsPage() {
  const [loading, setLoading] = useState(false)

  const exportOrders = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('orders').select('*')
        downloadCsv('orders.csv', Array.isArray(data) ? data : [])
      } else {
        const raw = localStorage.getItem('freshfarm_orders')
        downloadCsv('orders.csv', raw ? JSON.parse(raw) : [])
      }
    } finally { setLoading(false) }
  }

  const exportFarmers = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('profiles').select('*').ilike('role', 'farmer')
        downloadCsv('farmers.csv', Array.isArray(data) ? data : [])
      } else {
        downloadCsv('farmers.csv', [])
      }
    } finally { setLoading(false) }
  }

  const exportLots = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured) {
        const { data } = await supabase.from('harvest_lots').select('*')
        downloadCsv('harvest_lots.csv', Array.isArray(data) ? data : [])
      } else {
        downloadCsv('harvest_lots.csv', [])
      }
    } finally { setLoading(false) }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Reports & CSV Export</h1>
        <p className="text-muted-foreground">One-click export</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="p-6 flex flex-col items-center gap-3"><p className="font-semibold">Orders</p><Button onClick={exportOrders} disabled={loading}><Download className="h-4 w-4 mr-2" /> Export Orders CSV</Button></CardContent></Card>
        <Card><CardContent className="p-6 flex flex-col items-center gap-3"><p className="font-semibold">Farmers</p><Button onClick={exportFarmers} disabled={loading}><Download className="h-4 w-4 mr-2" /> Export Farmers CSV</Button></CardContent></Card>
        <Card><CardContent className="p-6 flex flex-col items-center gap-3"><p className="font-semibold">Harvest Lots</p><Button onClick={exportLots} disabled={loading}><Download className="h-4 w-4 mr-2" /> Export Lots CSV</Button></CardContent></Card>
      </div>
    </div>
  )
}
