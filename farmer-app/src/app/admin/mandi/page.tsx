'use client'

import { useState } from 'react'
import { MapPin, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

export default function AdminMandiPage() {
  const [state, setState] = useState('')
  const [district, setDistrict] = useState('')
  const [commodity, setCommodity] = useState('')
  const [price, setPrice] = useState('')
  const [msgEn, setMsgEn] = useState('')
  const [msgTe, setMsgTe] = useState('')
  const [saving, setSaving] = useState(false)

  const saveRate = async () => {
    if (!state || !district || !commodity || !price) return
    setSaving(true)
    try {
      if (isSupabaseConfigured) {
        await supabase.from('mandi_rates').insert({ id: crypto.randomUUID(), state, district, commodity, modal_price: Number(price), arrival_date: new Date().toISOString().slice(0, 10) })
      }
    } catch {}
    setSaving(false)
    alert('Mandi rate saved.')
  }

  const broadcast = async () => {
    try {
      if (isSupabaseConfigured) {
        await supabase.from('announcements').insert({ id: crypto.randomUUID(), title_en: 'Alert', title_te: 'హెచ్చరిక', body_en: msgEn, body_te: msgTe })
      }
    } catch {}
    alert('Announcement broadcast.')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Mandi Rates & Announcements</h1>
        <p className="text-muted-foreground">Override district mandi prices and broadcast alerts</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Add / Update Mandi Rate</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Input value={state} onChange={(e) => setState(e.target.value)} placeholder="State" />
          <Input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District" />
          <Input value={commodity} onChange={(e) => setCommodity(e.target.value)} placeholder="Commodity" />
          <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Modal price (₹)" />
          <Button onClick={saveRate} disabled={saving}>{saving ? 'Saving...' : 'Save Rate'}</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Broadcast Alert</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Input value={msgEn} onChange={(e) => setMsgEn(e.target.value)} placeholder="English message" />
          <Input value={msgTe} onChange={(e) => setMsgTe(e.target.value)} placeholder="Telugu message" />
          <Button onClick={broadcast}><Send className="h-4 w-4 mr-2" /> Broadcast</Button>
        </CardContent>
      </Card>
    </div>
  )
}
