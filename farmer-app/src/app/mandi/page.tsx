'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Leaf } from 'lucide-react'

type MandiRecord = {
  commodity: string
  market: string
  district: string
  state: string
  min_price: number
  max_price: number
  modal_price: number
  arrival_date: string
}

type MandiApiResponse = {
  success?: boolean
  source?: string
  message?: string
  records?: MandiRecord[]
  forecast?: { trend?: string; percentChange?: string; expectedPerKg?: string; reason?: string; reasonTelugu?: string }
}

const STATE_MARKETS: Record<string, Record<string, string[]>> = {
  'Andhra Pradesh': {
    Annamayya: ['MADANAPALLE APMC'],
    Guntur: ['GUNTUR APMC'],
    Krishna: ['VIJAYAWADA APMC'],
    'SPSR Nellore': ['NELLORE APMC'],
    Kurnool: ['KURNOOL APMC'],
    Tirupati: ['TIRUPATI APMC'],
  },
  Telangana: {
    Hyderabad: ['HYDERABAD APMC'],
    Warangal: ['WARANGAL APMC'],
    Nizamabad: ['NIZAMABAD APMC'],
    Khammam: ['KHAMMAM APMC'],
    Karimnagar: ['KARIMNAGAR APMC'],
  },
  Karnataka: {
    'Bengaluru Urban': ['BANGALORE APMC'],
    Mysuru: ['MYSORE APMC'],
    Dharwad: ['HUBLI APMC'],
    Belagavi: ['BELGAUM APMC'],
    Kalaburagi: ['GULBARGA APMC'],
  },
  'Tamil Nadu': {
    Chennai: ['CHENNAI APMC'],
    Coimbatore: ['COIMBATORE APMC'],
    Madurai: ['MADURAI APMC'],
    Tiruchirappalli: ['TRICHY APMC'],
    Salem: ['SALEM APMC'],
  },
  Maharashtra: {
    Pune: ['PUNE APMC'],
    Mumbai: ['MUMBAI APMC'],
    Nagpur: ['NAGPUR APMC'],
    Nashik: ['NASHIK APMC'],
    'Chhatrapati Sambhajinagar': ['AURANGABAD APMC'],
  },
}

const COMMODITIES = ['Tomato', 'Chilli', 'Onion', 'Paddy', 'Cotton', 'Potato', 'Cabbage', 'Cauliflower']

export default function MandiPage() {
  const [state, setState] = useState('Andhra Pradesh')
  const [district, setDistrict] = useState('')
  const [market, setMarket] = useState('')
  const [commodity, setCommodity] = useState('Tomato')
  const [records, setRecords] = useState<MandiRecord[]>([])
  const [forecast, setForecast] = useState<MandiApiResponse['forecast'] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const districts = useMemo(() => Object.keys(STATE_MARKETS[state] || {}), [state])
  const markets = useMemo(() => (district ? STATE_MARKETS[state]?.[district] || [] : []), [state, district])

  useEffect(() => {
    if (!districts.includes(district)) setDistrict(districts[0] || '')
  }, [districts, district])

  useEffect(() => {
    const list = district ? STATE_MARKETS[state]?.[district] || [] : []
    if (!list.includes(market)) setMarket(list[0] || '')
  }, [state, district, market])

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const qs = new URLSearchParams()
      qs.set('state', state)
      if (district) qs.set('district', district)
      if (market) qs.set('market', market)
      if (commodity) qs.set('commodity', commodity)
      const res = await fetch(`/api/mandi?${qs.toString()}`, { cache: 'no-store' })
      const data = (await res.json().catch(() => null)) as MandiApiResponse | null
      if (!res.ok || !data) throw new Error('Failed to load')
      setRecords(Array.isArray(data.records) ? data.records : [])
      setForecast(data.forecast ?? null)
      if (data.message) setError(data.message)
      else setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load')
      setRecords([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, district, market, commodity])

  const top = records[0]
  const modal = top?.modal_price ?? 0

  return (
    <div className="min-h-screen bg-[#030E09] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <div>
          <h1 className="text-lg font-extrabold">Mandi Rates • మండి రేట్లు</h1>
          <p className="text-[11px] text-white/60">All-India live rates</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md space-y-4 px-4 pt-4">
        <div className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4 space-y-3">
          <div>
            <label className="text-[10px] font-bold text-white/60">State</label>
            <select value={state} onChange={(e) => setState(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white">
              {Object.keys(STATE_MARKETS).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-white/60">District</label>
            <select value={district} onChange={(e) => setDistrict(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white">
              {districts.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-white/60">Mandal / APMC</label>
            <select value={market} onChange={(e) => setMarket(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white">
              {markets.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-white/60">Crop</label>
            <select value={commodity} onChange={(e) => setCommodity(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white">
              {COMMODITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
            <p className="text-[10px] text-white/60">1 kg</p>
            <p className="text-sm font-extrabold text-emerald-300">{modal ? `₹${(modal / 100).toFixed(2)}` : '—'}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
            <p className="text-[10px] text-white/60">10 kg</p>
            <p className="text-sm font-extrabold text-emerald-300">{modal ? `₹${(modal / 10).toFixed(2)}` : '—'}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
            <p className="text-[10px] text-white/60">1 Quintal</p>
            <p className="text-sm font-extrabold text-emerald-300">{modal ? `₹${modal.toLocaleString('en-IN')}` : '—'}</p>
          </div>
        </div>

        {forecast && (
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4">
            <p className="text-xs font-extrabold text-amber-300">Tomorrow AI</p>
            <p className="mt-1 text-lg font-extrabold text-amber-300">{forecast.expectedPerKg || '—'}</p>
            <p className="text-[10px] text-white/60">{forecast.percentChange || ''} • {forecast.reason || forecast.reasonTelugu || ''}</p>
          </div>
        )}

        {loading && <p className="text-center text-xs text-white/60">Loading...</p>}
        {error && <p className="text-center text-xs text-amber-300">{error}</p>}

        <div className="space-y-2">
          {records.map((r, i) => (
            <div key={i} className="rounded-xl border border-emerald-500/20 bg-[#0A2E23] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold">{r.market}</span>
                <span className="text-emerald-300">₹{r.modal_price.toLocaleString('en-IN')}/qtl</span>
              </div>
              <p className="text-white/60">{r.district}, {r.state} • {r.arrival_date}</p>
              <p className="text-white/60">Min ₹{r.min_price} • Max ₹{r.max_price}</p>
            </div>
          ))}
          {!loading && records.length === 0 && <p className="text-center text-xs text-white/60">No records found.</p>}
        </div>
      </main>
    </div>
  )

}