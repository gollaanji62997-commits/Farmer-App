'use client'

import { useState } from 'react'
import { Sprout, MessageCircle, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

type Scheme = {
  id: string
  name: string
  nameTe: string
  desc: string
  eligibility: string
  docs: string
  apply: string
  link: string
  checklist: string[]
  minLand: number
  maxLand: number
  categories: string[]
  crops: string[]
}

const SCHEMES: Scheme[] = [
  { id: 'pmkisan', name: 'PM-Kisan', nameTe: 'పీఎం-కిసాన్', desc: '₹6,000/year in 3 installments to small/marginal farmers.', eligibility: 'Landholding farmers up to 2 hectares.', docs: 'Aadhaar, land records, bank account.', apply: 'Register on pmkisan.gov.in or at CSC.', minLand: 0, maxLand: 5, categories: ['small', 'marginal', 'medium'], link: 'https://www.india.gov.in/', checklist: ['Aadhaar card', 'Land records', 'Bank account', 'Passport photo'], crops: ['all'] },
  { id: 'pmfby', name: 'PMFBY Crop Insurance', nameTe: 'పీఎంఎఫ్‌బీవై పంట బీమా', desc: 'Crop insurance against natural calamities.', eligibility: 'All farmers growing notified crops.', docs: 'Aadhaar, land records, sowing certificate.', apply: 'Apply via bank/CSC before cutoff date.', minLand: 0, maxLand: 100, categories: ['all'], link: 'https://www.india.gov.in/', checklist: ['Aadhaar card', 'Land records', 'Bank account', 'Passport photo'], crops: ['all'] },
  { id: 'kcc', name: 'Kisan Credit Card (KCC)', nameTe: 'కిసాన్ క్రెడిట్ కార్డ్', desc: 'Short-term credit up to ₹3 lakh at 4% interest.', eligibility: 'Farmers with land records.', docs: 'Land records, ID proof, photo.', apply: 'Apply at any bank branch.', minLand: 0.5, maxLand: 100, categories: ['all'], link: 'https://www.india.gov.in/', checklist: ['Aadhaar card', 'Land records', 'Bank account', 'Passport photo'], crops: ['all'] },
  { id: 'rythu', name: 'Rythu Bharosa', nameTe: 'రైతు భరోసా', desc: 'State subsidy ₹13,500/year to AP farmers.', eligibility: 'AP farmers with land records.', docs: 'Aadhaar, land records, bank account.', apply: 'Apply via village secretariat.', minLand: 0, maxLand: 100, categories: ['all'], link: 'https://www.india.gov.in/', checklist: ['Aadhaar card', 'Land records', 'Bank account', 'Passport photo'], crops: ['all'] },
  { id: 'drip', name: 'Drip Irrigation Subsidy', nameTe: 'డ్రిప్ ఇరిగేషన్ సబ్సిడీ', desc: 'Up to 55% subsidy on micro-irrigation.', eligibility: 'Farmers with land and water source.', docs: 'Land records, quotation, ID.', apply: 'Apply via horticulture department.', minLand: 0.5, maxLand: 100, categories: ['all'], link: 'https://www.india.gov.in/', checklist: ['Aadhaar card', 'Land records', 'Bank account', 'Passport photo'], crops: ['all'] },
]

export default function SchemesPage() {
  const [landSize, setLandSize] = useState('')
  const [category, setCategory] = useState('small')
  const [cropType, setCropType] = useState('all')
  const [filter, setFilter] = useState('')
  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null)
  const [chatInput, setChatInput] = useState('')
  const [chat, setChat] = useState<{ role: 'user' | 'ai'; text: string }[]>([])
  const [loading, setLoading] = useState(false)

  const eligible = SCHEMES.filter((s) => {
    const land = Number(landSize) || 0
    if (land < s.minLand || land > s.maxLand) return false
    if (!s.categories.includes('all') && !s.categories.includes(category)) return false
    if (!s.crops.includes('all') && !s.crops.includes(cropType)) return false
    if (filter && !s.name.toLowerCase().includes(filter.toLowerCase()) && !s.nameTe.includes(filter)) return false
    return true
  })

  const sendChat = async () => {
    if (!chatInput.trim()) return
    const q = chatInput.trim()
    setChat((c) => [...c, { role: 'user', text: q }])
    setChatInput('')
    setLoading(true)
    try {
      const res = await fetch('/api/ai-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q, context: 'farmer schemes loans subsidies' }),
      })
      const data = await res.json().catch(() => null)
      const reply = data?.reply || data?.message || 'Sorry, could not get an answer right now.'
      setChat((c) => [...c, { role: 'ai', text: reply }])
    } catch {
      setChat((c) => [...c, { role: 'ai', text: 'Network error. Please try again.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7FAF7] pb-24">
      <header className="mx-auto w-full max-w-3xl px-4 pt-4 flex items-center gap-2.5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm">
          <Sprout className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-lg font-extrabold tracking-tight text-gray-900">Govt Schemes & Farm Loan AI</h1>
          <p className="text-[11px] text-gray-500">ప్రభుత్వ పథకాలు & రైతు రుణాలు</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Eligibility Checker</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input type="number" value={landSize} onChange={(e) => setLandSize(e.target.value)} placeholder="Land size (acres)" />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-md border px-2 py-2">
              <option value="small">Small farmer</option>
              <option value="marginal">Marginal farmer</option>
              <option value="medium">Medium farmer</option>
            </select>
            <Input value={cropType} onChange={(e) => setCropType(e.target.value)} placeholder="Crop type (e.g. paddy)" />
            <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter schemes..." />
          </CardContent>
        </Card>

        <div className="space-y-3">
          {eligible.map((s) => (
            <Card key={s.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-900">{s.name}</h3>
                  <span className="text-xs text-emerald-700 font-semibold">{s.nameTe}</span>
                </div>
                <p className="text-sm text-gray-700">{s.desc}</p>
                <p className="text-xs text-gray-600"><strong>Eligibility:</strong> {s.eligibility}</p>
                <p className="text-xs text-gray-600"><strong>Documents:</strong> {s.docs}</p>
                <p className="text-xs text-gray-600"><strong>How to Apply:</strong> {s.apply}</p>
                <div className="flex gap-2 mt-2">
                  <button type="button" onClick={() => setSelectedScheme(s)} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">Eligibility Checklist</button>
                  <a href={s.link} target="_blank" rel="noreferrer" className="rounded-xl border border-emerald-600 px-3 py-1.5 text-xs font-bold text-emerald-700">Official Link</a>
                </div>
              </CardContent>
            </Card>
          ))}
          {eligible.length === 0 && (
            <Card className="p-6 text-center text-sm text-gray-500">No schemes match. Adjust inputs.</Card>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>AI Chat Helper</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="max-h-64 overflow-y-auto space-y-2">
              {chat.map((m, i) => (
                <div key={i} className={`rounded-lg p-2 text-sm ${m.role === 'user' ? 'bg-emerald-50 text-emerald-900' : 'bg-gray-100 text-gray-800'}`}>
                  {m.text}
                </div>
              ))}
              {loading && <p className="text-xs text-gray-500">Thinking...</p>}
            </div>
            <div className="flex gap-2">
              <Input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Ask about loans & subsidies..." onKeyDown={(e) => e.key === 'Enter' && sendChat()} />
              <Button onClick={sendChat} disabled={loading}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
        {selectedScheme && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 text-gray-900 shadow-xl">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold">{selectedScheme.name} Checklist</h2>
                <button type="button" onClick={() => setSelectedScheme(null)} className="text-gray-500">✕</button>
              </div>
              <ul className="mt-3 list-disc pl-5 text-xs text-gray-700 space-y-1">
                {selectedScheme.checklist.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
              <a href={selectedScheme.link} target="_blank" rel="noreferrer" className="mt-4 block rounded-xl bg-emerald-600 py-2 text-center text-sm font-bold text-white">Open Official Portal</a>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
