'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ShoppingCart,
  Volume2,
  Plus,
  Minus,
  X,
  Search,
} from 'lucide-react'

type Lang = 'te' | 'en'

type Product = {
  id: string
  name: string
  brand: string
  category: string
  unitSize: string
  price: number
  dosagePerAcre: string
  unitsPerAcre: number
  batchCode: string
  usageTe: string
  usageEn: string
}

type CartItem = { productId: string; quantity: number }

const PRODUCTS: Product[] = [
  { id: 'p1', name: 'Syngenta Saaho (TO-3251) Hybrid Tomato Seeds', brand: 'Syngenta', category: 'Seeds', unitSize: '3,500 seeds pack', price: 950, dosagePerAcre: '1 pack / acre', unitsPerAcre: 1, batchCode: 'BATCH-IN-2026A', usageTe: 'ఎకరాకు 1 ప్యాక్ విత్తండి. నాటే ముందు విత్తనాలను చికిత్స చేయండి.', usageEn: 'Sow 1 pack per acre. Treat seeds before sowing.' },
  { id: 'p2', name: 'Mahyco Jowar (CSH 24 MF) Seeds', brand: 'Mahyco', category: 'Seeds', unitSize: '4 kg bag', price: 480, dosagePerAcre: '1 bag (4 kg) / acre', unitsPerAcre: 1, batchCode: 'BATCH-IN-2026B', usageTe: 'ఎకరాకు 4 కిలోలు విత్తండి.', usageEn: 'Sow 4 kg per acre.' },
  { id: 'p3', name: 'Bayer Confidor (Imidacloprid 17.8% SL)', brand: 'Bayer', category: 'Crop Protection', unitSize: '250 ml bottle', price: 420, dosagePerAcre: '1 bottle (250 ml) / acre', unitsPerAcre: 1, batchCode: 'BATCH-IN-2026C', usageTe: 'ఎకరాకు 250 ml నీటిలో కలిపి స్ప్రే చేయండి.', usageEn: 'Spray 250 ml per acre diluted in water.' },
  { id: 'p4', name: 'Syngenta Amistar Top Fungicide', brand: 'Syngenta', category: 'Crop Protection', unitSize: '200 ml bottle', price: 680, dosagePerAcre: '1 bottle (200 ml) / acre', unitsPerAcre: 1, batchCode: 'BATCH-IN-2026D', usageTe: 'ఎకరాకు 200 ml స్ప్రే చేయండి.', usageEn: 'Spray 200 ml per acre.' },
  { id: 'p5', name: 'IFFCO Nano Urea Liquid', brand: 'IFFCO', category: 'Fertilizers', unitSize: '500 ml bottle', price: 225, dosagePerAcre: '1 bottle (500 ml) / acre', unitsPerAcre: 1, batchCode: 'BATCH-IN-2026E', usageTe: 'ఎకరాకు 500 ml స్ప్రే చేయండి.', usageEn: 'Spray 500 ml per acre.' },
  { id: 'p6', name: 'Coromandel Gromor 14-35-14 NPK', brand: 'Coromandel', category: 'Fertilizers', unitSize: '50 kg bag', price: 1470, dosagePerAcre: '1 bag / acre', unitsPerAcre: 1, batchCode: 'BATCH-IN-2026F', usageTe: 'ఎకరాకు 1 బ్యాగ్ వేయండి.', usageEn: 'Apply 1 bag per acre.' },
  { id: 'p7', name: 'Neem Oil 1500 PPM (Organic Pest Control)', brand: 'Organic', category: 'Organic', unitSize: '1 Liter', price: 340, dosagePerAcre: '1 Liter / acre', unitsPerAcre: 1, batchCode: 'BATCH-IN-2026G', usageTe: 'ఎకరాకు 1 లీటర్ స్ప్రే చేయండి.', usageEn: 'Spray 1 liter per acre.' },
  { id: 'p8', name: 'Trichoderma Viride Bio-Fungicide', brand: 'Bio', category: 'Organic', unitSize: '1 kg pack', price: 180, dosagePerAcre: '1 kg / acre', unitsPerAcre: 1, batchCode: 'BATCH-IN-2026H', usageTe: 'ఎకరాకు 1 కిలో వేయండి.', usageEn: 'Apply 1 kg per acre.' },
]

const CATEGORIES = ['All', 'Seeds', 'Fertilizers', 'Crop Protection', 'Organic']

export default function ProductsPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [farmAcres, setFarmAcres] = useState<number>(1)
  const [category, setCategory] = useState<string>('All')
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [delivery, setDelivery] = useState<'COD' | 'Escrow UPI'>('COD')
  const [address, setAddress] = useState('')
  const [receipt, setReceipt] = useState<{ id: string; total: number } | null>(null)

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ff_cart')
      if (raw) setCart(JSON.parse(raw))
    } catch {
      setCart([])
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('ff_cart', JSON.stringify(cart))
    } catch {
      // ignore
    }
  }, [cart])

  const recommendedUnits = (p: Product) => Math.ceil(farmAcres * p.unitsPerAcre)

  const addToCart = (productId: string, qty?: number) => {
    const rec = recommendedUnits(PRODUCTS.find((p) => p.id === productId)!)
    const q = qty ?? rec
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === productId)
      if (existing) {
        return prev.map((c) => (c.productId === productId ? { ...c, quantity: c.quantity + q } : c))
      }
      return [...prev, { productId, quantity: q }]
    })
  }

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.productId === productId ? { ...c, quantity: Math.max(1, c.quantity + delta) } : c))
        .filter((c) => c.quantity > 0),
    )
  }

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId))
  }

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0)
  const cartTotal = cart.reduce((s, c) => {
    const p = PRODUCTS.find((x) => x.id === c.productId)
    return s + (p ? p.price * c.quantity : 0)
  }, 0)

  const placeOrder = () => {
    if (!address.trim()) {
      alert(t('చిరునామా వేయండి.', 'Enter delivery address.'))
      return
    }
    const id = `INP-${Date.now()}`
    const order = { id, items: cart, total: cartTotal, delivery, address, createdAt: new Date().toISOString() }
    try {
      const raw = localStorage.getItem('ff_input_orders')
      const list = raw ? JSON.parse(raw) : []
      list.push(order)
      localStorage.setItem('ff_input_orders', JSON.stringify(list))
    } catch {
      // ignore
    }
    setCart([])
    try {
      localStorage.removeItem('ff_cart')
    } catch {
      // ignore
    }
    setReceipt({ id, total: cartTotal })
    setCartOpen(false)
  }

  const speak = (p: Product) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const text = lang === 'te' ? p.usageTe : p.usageEn
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      window.speechSynthesis.speak(u)
    } catch {
      // ignore
    }
  }

  const filtered = PRODUCTS.filter((p) => {
    const catOk = category === 'All' || p.category === category
    const qOk = !query || p.name.toLowerCase().includes(query.toLowerCase()) || p.brand.toLowerCase().includes(query.toLowerCase())
    return catOk && qOk
  })

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-gray-900">
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3 max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="text-sm font-extrabold text-gray-900">Input Store</p>
            <p className="text-[10px] text-gray-500">విత్తనాలు & ఎరువులు</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative h-9 w-9 inline-flex items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
              aria-label="Cart"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#16A34A] text-white text-[9px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
              className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
            >
              {lang === 'te' ? 'EN' : 'TE'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Farm size selector */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3 sticky top-16 z-20">
          <p className="text-xs font-bold text-gray-700">{t('నా పొలం విస్తీర్ణం', 'My Farm Size')}</p>
          <div className="flex flex-wrap gap-2">
            {[0.5, 1, 2, 3, 5].map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setFarmAcres(a)}
                className={`px-3 py-2 rounded-full text-xs font-bold border ${
                  farmAcres === a ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'
                }`}
              >
                {a} {t('ఎకరం', 'Acre')}
              </button>
            ))}
            <input
              type="number"
              step="0.5"
              value={farmAcres}
              onChange={(e) => setFarmAcres(parseFloat(e.target.value) || 0.5)}
              className="w-24 h-9 rounded-full border border-gray-200 px-3 text-xs text-gray-900"
            />
          </div>
        </div>

        {/* Category filter */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`shrink-0 px-3 py-2 rounded-full text-xs font-bold border ${
                category === c ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('శోధించండి', 'Search')}
            className="w-full h-11 rounded-xl border border-gray-200 pl-10 pr-3 text-gray-900"
          />
        </div>

        {/* Product cards */}
        <div className="space-y-3">
          {filtered.map((p) => {
            const rec = recommendedUnits(p)
            const cartItem = cart.find((c) => c.productId === p.id)
            const overBuy = cartItem && cartItem.quantity > rec
            return (
              <div key={p.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.brand} • {p.unitSize}</p>
                  </div>
                  <span className="text-sm font-extrabold text-[#16A34A]">₹{p.price}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-50 text-emerald-700">
                    ✅ {t('Genuine MRP Verified', 'Genuine MRP Verified')}
                  </span>
                  <span className="text-[10px] text-gray-400">Batch: {p.batchCode}</span>
                </div>
                <p className="text-xs text-gray-600">
                  {t('డోసేజ్', 'Dosage')}: {p.dosagePerAcre}
                </p>
                <div className="rounded-xl bg-emerald-50 p-2 text-xs font-bold text-emerald-800">
                  ✅ {t('కోసం', 'For')} {farmAcres} {t('ఎకరా(లు)', 'Acre(s)')}: {t('మీకు కేవలం', 'You only need')} {rec} {t('యూనిట్(లు)', 'unit(s)')}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => addToCart(p.id, rec)}
                    className="flex-1 h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold"
                  >
                    {t('ఖచ్చితమైన పరిమాణం జోడించు', 'Add Exact')} ({rec})
                  </button>
                  <button
                    type="button"
                    onClick={() => speak(p)}
                    className="h-10 px-3 rounded-full border border-gray-200 text-gray-600 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Volume2 className="h-3 w-3" /> 🔊
                  </button>
                </div>
                {overBuy && (
                  <p className="text-xs text-amber-700 bg-amber-50 rounded-xl p-2">
                    ⚠️ {t('గమనిక', 'Note')}: {rec} {t('యూనిట్(లు) సరిపోతాయి', 'unit(s) is enough for')} {farmAcres} {t('ఎకరా(లు)', 'acre(s)')}. {t('అదనపు డబ్బు వృథా చేయవద్దు!', 'Avoid wasting extra money!')}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </main>

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <p className="text-sm font-extrabold text-gray-900">{t('కార్ట్', 'Cart')}</p>
              <button type="button" onClick={() => setCartOpen(false)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 && <p className="text-center text-gray-400 text-sm">{t('కార్ట్ ఖాళీ', 'Cart is empty')}</p>}
              {cart.map((c) => {
                const p = PRODUCTS.find((x) => x.id === c.productId)
                if (!p) return null
                const rec = recommendedUnits(p)
                const over = c.quantity > rec
                return (
                  <div key={c.productId} className="rounded-xl border border-gray-100 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-gray-900">{p.name}</p>
                      <button type="button" onClick={() => removeFromCart(c.productId)} className="text-red-600 text-xs">✕</button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => updateQty(c.productId, -1)} className="h-7 w-7 rounded-full border border-gray-200 inline-flex items-center justify-center">
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-sm font-bold">{c.quantity}</span>
                        <button type="button" onClick={() => updateQty(c.productId, 1)} className="h-7 w-7 rounded-full border border-gray-200 inline-flex items-center justify-center">
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-extrabold text-[#16A34A]">₹{p.price * c.quantity}</span>
                    </div>
                    {over && (
                      <p className="text-[10px] text-amber-700">⚠️ {rec} {t('యూనిట్(లు) సరిపోతాయి', 'unit(s) enough')}.</p>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="p-4 border-t border-gray-100 space-y-3">
              <div className="flex items-center justify-between text-sm font-bold">
                <span>{t('మొత్తం', 'Total')}</span>
                <span className="text-[#16A34A]">₹{cartTotal}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDelivery('COD')}
                  className={`flex-1 h-9 rounded-full text-xs font-bold border ${delivery === 'COD' ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'}`}
                >
                  COD
                </button>
                <button
                  type="button"
                  onClick={() => setDelivery('Escrow UPI')}
                  className={`flex-1 h-9 rounded-full text-xs font-bold border ${delivery === 'Escrow UPI' ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'}`}
                >
                  Escrow UPI
                </button>
              </div>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t('డెలివరీ చిరునామా/గ్రామం', 'Delivery address/village')}
                className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
              />
              <button
                type="button"
                onClick={placeOrder}
                disabled={cart.length === 0}
                className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold disabled:opacity-50"
              >
                {t('ఆర్డర్ చేయండి', 'Place Input Order')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <p className="text-sm font-extrabold text-gray-900">{t('ఆర్డర్ రసీదు', 'Order Receipt')}</p>
            <p className="text-xs text-gray-600">Order ID: {receipt.id}</p>
            <p className="text-xs text-gray-600">{t('మొత్తం', 'Total')}: ₹{receipt.total}</p>
            <p className="text-xs text-gray-600">{t('అంచనా డెలివరీ', 'Expected delivery')}: 3-5 {t('రోజులు', 'days')}</p>
            <button type="button" onClick={() => setReceipt(null)} className="w-full h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold">
              {t('సరే', 'OK')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}