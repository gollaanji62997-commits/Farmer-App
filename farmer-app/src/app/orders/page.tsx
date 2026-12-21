'use client'

import { useState } from 'react'
import Link from 'next/link'
import ChatDrawer from '@/components/ChatDrawer'

const ORDERS = [
  { id: 'FF-8902', crop: '500 kg Nati Tomato', amount: '₹11,500', buyer: 'Buyer A' },
  { id: 'FF-8910', crop: '200 kg Onion', amount: '₹18,000', buyer: 'Buyer B' },
]

export default function OrdersPage() {
  const [chatOpen, setChatOpen] = useState(false)
  const [activeChat, setActiveChat] = useState<string | null>(null)
  const [activeTitle, setActiveTitle] = useState<string>('')

  return (
    <div className="min-h-screen bg-[#030E09] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <h1 className="text-lg font-extrabold">Orders / ఆర్డర్లు</h1>
      </header>
      <main className="mx-auto w-full max-w-md space-y-3 px-4 pt-4">
        {ORDERS.map((o) => (
          <div key={o.id} className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4">
            <p className="text-sm font-bold">#{o.id} • {o.crop}</p>
            <p className="text-xs text-white/60">{o.buyer} • {o.amount}</p>
            <button
              type="button"
              onClick={() => {
                setActiveChat(o.id)
                setActiveTitle(`Chat with ${o.buyer}`)
                setChatOpen(true)
              }}
              className="mt-3 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white"
            >
              Chat with Buyer / కొనుగోలుదారుతో చాట్
            </button>
          </div>
        ))}
      </main>
      <ChatDrawer open={chatOpen} onClose={() => setChatOpen(false)} chatId={activeChat || 'order'} title={activeTitle} />
    </div>
  )
}