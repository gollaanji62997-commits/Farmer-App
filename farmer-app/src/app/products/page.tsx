'use client'

import { useState } from 'react'
import Link from 'next/link'
import { X, ShoppingCart } from 'lucide-react'

type Product = {
  id: string
  name: string
  category: string
  price: string
  usage: string
}

const PRODUCTS: Product[] = [
  { id: 'p1', name: 'Hybrid Tomato Seeds', category: 'Seeds', price: '₹450 / 10g', usage: 'Sow 1 seed per pot, transplant in 25 days.' },
  { id: 'p2', name: 'Onion Seeds N-53', category: 'Seeds', price: '₹320 / 10g', usage: 'Direct sow, keep moist for 10 days.' },
  { id: 'p3', name: 'NPK 19-19-19', category: 'Fertilizers', price: '₹1,200 / 25kg', usage: 'Apply 2kg per acre every 15 days.' },
  { id: 'p4', name: 'Vermicompost', category: 'Fertilizers', price: '₹800 / 50kg', usage: 'Mix with soil before sowing.' },
  { id: 'p5', name: 'Neem Oil Spray', category: 'Pesticides', price: '₹350 / 1L', usage: '5ml per liter water, spray weekly.' },
  { id: 'p6', name: 'Copper Oxychloride', category: 'Pesticides', price: '₹420 / 500g', usage: '2g per liter water for leaf spot.' },
  { id: 'p7', name: 'Hand Sprayer', category: 'Tools', price: '₹950', usage: '16L capacity for field spraying.' },
  { id: 'p8', name: 'Drip Kit', category: 'Tools', price: '₹3,500', usage: 'Covers 1 acre with 16mm laterals.' },
]

const CATEGORIES = ['Seeds', 'Fertilizers', 'Pesticides', 'Tools']

export default function ProductsPage() {
  const [category, setCategory] = useState<string>('Seeds')
  const [cartMsg, setCartMsg] = useState<string | null>(null)

  const addToCart = (p: Product) => {
    try {
      const raw = localStorage.getItem('freshfarm-cart')
      const cart = raw ? JSON.parse(raw) : []
      cart.unshift({ id: p.id, name: p.name, price: p.price, at: new Date().toISOString() })
      localStorage.setItem('freshfarm-cart', JSON.stringify(cart))
    } catch {
      // Ignore.
    }
    setCartMsg(`${p.name} added to cart`)
    setTimeout(() => setCartMsg(null), 2000)
  }

  return (
    <div className="min-h-screen bg-[#06241B] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <h1 className="text-lg font-extrabold">Explore Products / వ్యవసాయ ఉత్పత్తులు</h1>
      </header>
      <main className="mx-auto w-full max-w-md space-y-3 px-4 pt-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${category === c ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : 'border-white/10 bg-white/5 text-white/70'}`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {PRODUCTS.filter((p) => p.category === category).map((p) => (
            <div key={p.id} className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{p.name}</p>
                  <p className="text-[10px] text-white/60">{p.category}</p>
                </div>
                <p className="text-xs font-extrabold text-emerald-300">{p.price}</p>
              </div>
              <p className="mt-2 text-xs text-white/70">{p.usage}</p>
              <button
                type="button"
                onClick={() => addToCart(p)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white"
              >
                <ShoppingCart className="h-4 w-4" /> Add to Cart / Order
              </button>
            </div>
          ))}
        </div>
      </main>

      {cartMsg && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg">
          {cartMsg}
        </div>
      )}
    </div>
  )
}