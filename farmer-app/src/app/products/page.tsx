'use client'

import { useState } from 'react'
import Link from 'next/link'
import { X, ShoppingCart, Plus, Minus } from 'lucide-react'

type Product = {
  id: string
  name: string
  category: string
  price: number
  usage: string
}

const PRODUCTS: Product[] = [
  { id: 'p1', name: 'Hybrid Tomato Seeds', category: 'Seeds', price: 450, usage: 'Sow 1 seed per pot, transplant in 25 days.' },
  { id: 'p2', name: 'Onion Seeds N-53', category: 'Seeds', price: 320, usage: 'Direct sow, keep moist for 10 days.' },
  { id: 'p3', name: 'NPK 19-19-19', category: 'Fertilizers', price: 1200, usage: 'Apply 2kg per acre every 15 days.' },
  { id: 'p4', name: 'Vermicompost', category: 'Fertilizers', price: 800, usage: 'Mix with soil before sowing.' },
  { id: 'p5', name: 'Neem Oil Spray', category: 'Pesticides', price: 350, usage: '5ml per liter water, spray weekly.' },
  { id: 'p6', name: 'Copper Oxychloride', category: 'Pesticides', price: 420, usage: '2g per liter water for leaf spot.' },
  { id: 'p7', name: 'Hand Sprayer', category: 'Tools', price: 950, usage: '16L capacity for field spraying.' },
  { id: 'p8', name: 'Drip Kit', category: 'Tools', price: 3500, usage: 'Covers 1 acre with 16mm laterals.' },
]

const CATEGORIES = ['Seeds', 'Fertilizers', 'Pesticides', 'Tools']

type CartItem = { id: string; name: string; price: number; qty: number }

export default function ProductsPage() {
  const [category, setCategory] = useState<string>('Seeds')
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)

  const addToCart = (p: Product) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === p.id)
      if (existing) {
        return prev.map((c) => (c.id === p.id ? { ...c, qty: c.qty + 1 } : c))
      }
      return [...prev, { id: p.id, name: p.name, price: p.price, qty: 1 }]
    })
  }

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: Math.max(0, c.qty + delta) } : c))
        .filter((c) => c.qty > 0),
    )
  }

  const total = cart.reduce((s, c) => s + c.price * c.qty, 0)
  const count = cart.reduce((s, c) => s + c.qty, 0)

  const checkout = () => {
    try {
      localStorage.setItem('freshfarm-cart', JSON.stringify(cart))
    } catch {
      // Ignore.
    }
    alert('Order placed (demo)')
    setCart([])
    setCartOpen(false)
  }

  return (
    <div className="min-h-screen bg-[#030E09] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <h1 className="text-lg font-extrabold">Explore Products / వ్యవసాయ ఉత్పత్తులు</h1>
        <button type="button" onClick={() => setCartOpen(true)} className="ml-auto flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold">
          <ShoppingCart className="h-4 w-4" /> {count}
        </button>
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
                <p className="text-xs font-extrabold text-emerald-300">₹{p.price}</p>
              </div>
              <p className="mt-2 text-xs text-white/70">{p.usage}</p>
              <button
                type="button"
                onClick={() => addToCart(p)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white"
              >
                <ShoppingCart className="h-4 w-4" /> Add to Cart
              </button>
            </div>
          ))}
        </div>
      </main>

      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A2E23] p-4 text-white shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Cart / కార్ట్</h2>
              <button type="button" onClick={() => setCartOpen(false)}><X className="h-5 w-5 text-white/60" /></button>
            </div>
            <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
              {cart.length === 0 && <p className="text-xs text-white/60">Cart is empty.</p>}
              {cart.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-2 text-xs">
                  <div>
                    <p className="font-bold">{c.name}</p>
                    <p className="text-white/60">₹{c.price} each</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => updateQty(c.id, -1)} className="rounded-full border border-white/10 bg-white/5 p-1"><Minus className="h-3 w-3" /></button>
                    <span className="w-6 text-center">{c.qty}</span>
                    <button type="button" onClick={() => updateQty(c.id, 1)} className="rounded-full border border-white/10 bg-white/5 p-1"><Plus className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-sm font-bold">
              <span>Order Summary</span>
              <span className="text-emerald-300">₹{total.toLocaleString('en-IN')}</span>
            </div>
            <button type="button" onClick={checkout} disabled={cart.length === 0} className="mt-3 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white disabled:opacity-50">Place Order</button>
          </div>
        </div>
      )}
    </div>
  )
}