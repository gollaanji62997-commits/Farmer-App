'use client'
import Link from 'next/link'
export default function OrdersPage() {
  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <h1 className="text-lg font-extrabold">Orders / ఆర్డర్లు</h1>
      </header>
      <main className="mx-auto w-full max-w-md space-y-3 px-4 pt-4">
        {['#FF-8902 • 500 kg Nati Tomato • ₹11,500', '#FF-8910 • 200 kg Onion • ₹18,000'].map((o) => (
          <div key={o} className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4 text-sm font-bold">{o}</div>
        ))}
      </main>
    </div>
  )
}