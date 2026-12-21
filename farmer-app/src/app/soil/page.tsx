'use client'

import Link from 'next/link'
import { FlaskConical } from 'lucide-react'

const NUTRIENTS = [
  { name: 'Nitrogen (N)', value: 42, status: 'Medium', color: 'bg-amber-400' },
  { name: 'Phosphorus (P)', value: 18, status: 'Low', color: 'bg-rose-400' },
  { name: 'Potassium (K)', value: 35, status: 'Medium', color: 'bg-amber-400' },
]

export default function SoilPage() {
  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <div>
          <h1 className="text-lg font-extrabold">Soil Nutrients / నేల పోషకాలు</h1>
          <p className="text-[11px] text-white/60">Soil health dashboard</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md space-y-4 px-4 pt-4">
        <div className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-emerald-400" />
            <h2 className="text-sm font-extrabold">Organic Carbon: 0.62% (Good)</h2>
          </div>
          <p className="mt-1 text-xs text-white/60">pH: 6.8 • Moisture: 34%</p>
        </div>
        {NUTRIENTS.map((n) => (
          <div key={n.name} className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold">{n.name}</p>
              <span className="text-xs font-bold text-white/70">{n.status}</span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-white/10">
              <div className={`${n.color} h-2 rounded-full`} style={{ width: `${n.value * 2}%` }} />
            </div>
            <p className="mt-1 text-[10px] text-white/50">Level: {n.value} mg/kg</p>
          </div>
        ))}
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
          <h2 className="text-sm font-extrabold text-amber-300">Recommended Fertilizer Dosage</h2>
          <ul className="mt-2 space-y-1 text-xs text-white/80">
            <li>• DAP: 50 kg/acre</li>
            <li>• Urea: 25 kg/acre (split dose)</li>
            <li>• MOP: 20 kg/acre</li>
            <li>• Organic compost: 2 tons/acre</li>
          </ul>
        </div>
      </main>
    </div>
  )
}