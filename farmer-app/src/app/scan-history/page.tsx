'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

type ScanResult = { code: string; status: 'Genuine' | 'Warning'; at: string }

export default function ScanHistoryPage() {
  const [history, setHistory] = useState<ScanResult[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem('freshfarm-scanned-products')
      if (raw) setHistory(JSON.parse(raw))
    } catch {
      // Ignore.
    }
  }, [])

  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/profile" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <h1 className="text-lg font-extrabold">My Scanned Products / స్కాన్ చేసినవి</h1>
      </header>
      <main className="mx-auto w-full max-w-md space-y-2 px-4 pt-4">
        {history.length === 0 && <div className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4 text-sm">No scanned products yet.</div>}
        {history.map((h, i) => (
          <div key={i} className="flex items-center justify-between rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4 text-sm">
            <span>{h.code}</span>
            <span className={h.status === 'Genuine' ? 'text-emerald-300' : 'text-amber-300'}>{h.status}</span>
          </div>
        ))}
      </main>
    </div>
  )
}