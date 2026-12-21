'use client'
import Link from 'next/link'
export default function NewsPage() {
  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/profile" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <h1 className="text-lg font-extrabold">News / వ్యవసాయ వార్తలు</h1>
      </header>
      <main className="mx-auto w-full max-w-md space-y-3 px-4 pt-4">
        {['Tomato prices rise in AP mandis', 'New subsidy announced for drip irrigation', 'Weather alert: rain expected in Chittoor'].map((n) => (
          <div key={n} className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4 text-sm font-bold">{n}</div>
        ))}
      </main>
    </div>
  )
}