'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Camera, ShieldCheck } from 'lucide-react'

type ScanResult = {
  code: string
  status: 'Genuine' | 'Warning'
  at: string
}

export default function VerifyProductsPage() {
  const [code, setCode] = useState('')
  const [result, setResult] = useState<ScanResult | null>(null)
  const [history, setHistory] = useState<ScanResult[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('freshfarm-scanned-products')
      if (raw) setHistory(JSON.parse(raw))
    } catch {
      // Ignore.
    }
  }, [])

  const verify = (value: string) => {
    const trimmed = value.trim()
    if (!trimmed) return
    const status: 'Genuine' | 'Warning' = trimmed === 'FF-2026-OK' ? 'Genuine' : 'Warning'
    const entry: ScanResult = { code: trimmed, status, at: new Date().toISOString() }
    setResult(entry)
    const next = [entry, ...history].slice(0, 20)
    setHistory(next)
    try {
      localStorage.setItem('freshfarm-scanned-products', JSON.stringify(next))
    } catch {
      // Ignore.
    }
  }

  const handleCamera = () => {
    // Demo camera scan: fill with a known sample code.
    setCode('FF-2026-OK')
    verify('FF-2026-OK')
  }

  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <h1 className="text-lg font-extrabold">Verify Products / ఉత్పత్తుల తనిఖీ</h1>
      </header>
      <main className="mx-auto w-full max-w-md space-y-3 px-4 pt-4">
        <div className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4">
          <label className="text-[10px] font-bold text-white/60">Enter Batch Code / QR Code</label>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="FF-2026-OK"
            className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white"
          />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => verify(code)}
              className="flex-1 rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white"
            >
              Verify Now
            </button>
            <button
              type="button"
              onClick={handleCamera}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-bold text-white"
            >
              <Camera className="h-4 w-4" /> Scan Camera
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" />
        </div>

        {result && (
          <div className={`rounded-2xl border p-4 ${result.status === 'Genuine' ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-amber-500/30 bg-amber-500/10'}`}>
            <div className="flex items-center gap-2">
              <ShieldCheck className={`h-5 w-5 ${result.status === 'Genuine' ? 'text-emerald-300' : 'text-amber-300'}`} />
              <p className="text-sm font-extrabold">{result.code} — {result.status === 'Genuine' ? 'Genuine ✅' : 'Warning ⚠️'}</p>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4">
          <p className="text-xs font-extrabold text-emerald-300">My Scanned Products</p>
          <div className="mt-2 space-y-2">
            {history.length === 0 && <p className="text-xs text-white/60">No scanned products yet.</p>}
            {history.map((h, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs">
                <span>{h.code}</span>
                <span className={h.status === 'Genuine' ? 'text-emerald-300' : 'text-amber-300'}>{h.status}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}