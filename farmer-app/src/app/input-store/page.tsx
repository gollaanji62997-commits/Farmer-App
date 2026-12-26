'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Search,
  ShoppingCart,
  Plus,
  Minus,
  X,
  Loader2,
  MapPin,
  Navigation,
  QrCode,
  CheckCircle2,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import QrScannerModal from '@/components/QrScannerModal'
import type { InputProduct, ProductCategory, CartItem, PaymentMethod } from '@/types/input-store'

type Lang = 'te' | 'en'

const CATEGORY_FILTERS: { key: 'all' | ProductCategory; te: string; en: string }[] = [
  { key: 'Insecticide', te: 'క్రిమిసంహారకాలు', en: 'Insecticides' },
  { key: 'Fungicide', te: 'ఫంగిసైడ్లు', en: 'Fungicides' },
  { key: 'Fertilizer', te: 'ఎరువులు & NPK', en: 'Fertilizers & NPK' },
  { key: 'all', te: 'అన్నీ', en: 'View All' },
]

const ADD_CATEGORIES: ProductCategory[] = ['Insecticide', 'Fungicide', 'Fertilizer', 'Seeds']

export default function InputStorePage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const t = useCallback((te: string, en: string) => (lang === 'te' ? te : en), [lang])

  // Location
  const [location, setLocation] = useState<string>('')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)

  // Products
  const [products, setProducts] = useState<InputProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState<'all' | ProductCategory>('all')

  // Cart
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)

  // Checkout
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [farmerPhone, setFarmerPhone] = useState('')
  const [farmerLocation, setFarmerLocation] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD')
  const [placing, setPlacing] = useState(false)
  const [receipt, setReceipt] = useState<{ id: string; total: number } | null>(null)

  // Add product modal
  const [addOpen, setAddOpen] = useState(false)
  const [addName, setAddName] = useState('')
  const [addCategory, setAddCategory] = useState<ProductCategory>('Seeds')
  const [addBrand, setAddBrand] = useState('')
  const [addPrice, setAddPrice] = useState('')
  const [addUnit, setAddUnit] = useState('')
  const [addStock, setAddStock] = useState('')
  const [addQr, setAddQr] = useState('')
  const [addShop, setAddShop] = useState('')
  const [addLocation, setAddLocation] = useState('')
  const [addSaving, setAddSaving] = useState(false)
  const [addFormError, setAddFormError] = useState<string | null>(null)

  // QR scanner
  const [qrOpen, setQrOpen] = useState(false)

  // Debounce search
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(id)
  }, [search])

  // Load stored location
  useEffect(() => {
    try {
      const raw = localStorage.getItem('ff_input_store_location')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed?.name) setLocation(parsed.name)
        if (parsed?.lat && parsed?.lng) setCoords({ lat: parsed.lat, lng: parsed.lng })
      }
    } catch {
      // ignore
    }
  }, [])

  const handleGPS = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const la = pos.coords.latitude
        const lo = pos.coords.longitude
        setCoords({ lat: la, lng: lo })
        let name = 'My Location'
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${la}&lon=${lo}`,
          )
          const json = await res.json()
          const addr = json?.address || {}
          name = addr.village || addr.town || addr.city || addr.county || addr.state_district || 'My Location'
        } catch {
          // ignore
        }
        setLocation(name)
        try {
          localStorage.setItem('ff_input_store_location', JSON.stringify({ name, lat: la, lng: lo }))
        } catch {
          // ignore
        }
      },
      () => {
        // ignore
      },
    )
  }, [])

  // Auto GPS if no stored location
  useEffect(() => {
    try {
      if (!localStorage.getItem('ff_input_store_location')) {
        handleGPS()
      }
    } catch {
      handleGPS()
    }
  }, [handleGPS])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      let q = supabase.from('input_products').select('*').order('created_at', { ascending: false })
      const term = debouncedSearch.trim()
      if (term) {
        q = q.ilike('name', `%${term}%`)
      }
      if (category !== 'all') {
        q = q.eq('category', category)
      }
      const { data, error: err } = await q
      if (err) throw err
      setProducts((data as InputProduct[]) || [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load products')
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, category])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('input-products-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'input_products' }, () => {
        fetchProducts()
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchProducts])

  const shopCount = useMemo(() => {
    const set = new Set(products.map((p) => p.shop_name).filter(Boolean))
    return set.size
  }, [products])

  // Cart helpers
  const addToCart = (p: InputProduct) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === p.id)
      if (existing) {
        return prev.map((c) => (c.product.id === p.id ? { ...c, quantity: c.quantity + 1 } : c))
      }
      return [...prev, { product: p, quantity: 1 }]
    })
  }

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.product.id === id ? { ...c, quantity: Math.max(1, c.quantity + delta) } : c))
        .filter((c) => c.quantity > 0),
    )
  }

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((c) => c.product.id !== id))
  }

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0)
  const cartTotal = cart.reduce((s, c) => s + c.product.price * c.quantity, 0)

  const placeOrder = async () => {
    if (cart.length === 0) return
    if (!farmerPhone.trim()) {
      alert(t('ఫోన్ నంబర్ తప్పనిసరి.', 'Phone number is required.'))
      return
    }
    setPlacing(true)
    try {
      const items = cart.map((c) => ({
        id: c.product.id,
        name: c.product.name,
        quantity: c.quantity,
        price: c.product.price,
        unit: c.product.unit,
      }))
      const total = cartTotal
      const { data, error: err } = await supabase
        .from('input_orders')
        .insert([
          {
            items,
            total_amount: total,
            farmer_phone: farmerPhone.trim(),
            farmer_location: farmerLocation.trim() || location || null,
            payment_method: paymentMethod,
            status: 'pending',
          },
        ])
        .select()
        .single()
      if (err) throw err
      setCart([])
      setCheckoutOpen(false)
      setCartOpen(false)
      setReceipt({ id: data.id, total })
      setFarmerPhone('')
      setFarmerLocation('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to place order')
    } finally {
      setPlacing(false)
    }
  }

  const resetAddForm = () => {
    setAddName('')
    setAddCategory('Seeds')
    setAddBrand('')
    setAddPrice('')
    setAddUnit('')
    setAddStock('')
    setAddQr('')
    setAddShop('')
    setAddLocation('')
    setAddFormError(null)
  }

  const handleAddProduct = async () => {
    setAddFormError(null)
    if (!addName.trim()) {
      setAddFormError(t('పేరు తప్పనిసరి.', 'Name is required.'))
      return
    }
    if (!addUnit.trim()) {
      setAddFormError(t('యూనిట్ తప్పనిసరి.', 'Unit is required.'))
      return
    }
    const p = Number(addPrice)
    if (!Number.isFinite(p) || p < 0) {
      setAddFormError(t('ధర సరైన సంఖ్య కావాలి.', 'Price must be a valid number.'))
      return
    }
    const stock = Number(addStock)
    if (!Number.isFinite(stock) || stock < 0) {
      setAddFormError(t('స్టాక్ సరైన సంఖ్య కావాలి.', 'Stock must be a valid number.'))
      return
    }
    if (!addQr.trim()) {
      setAddFormError(t('QR కోడ్ తప్పనిసరి.', 'QR code is required.'))
      return
    }
    setAddSaving(true)
    const { error: err } = await supabase.from('input_products').insert([
      {
        name: addName.trim(),
        category: addCategory,
        price: p,
        unit: addUnit.trim(),
        brand: addBrand.trim() || null,
        stock_count: Math.floor(stock),
        verified_qr_code: addQr.trim(),
        shop_name: addShop.trim() || null,
        location: addLocation.trim() || location || null,
      },
    ])
    setAddSaving(false)
    if (err) {
      setAddFormError(err.message)
      return
    }
    resetAddForm()
    setAddOpen(false)
    fetchProducts()
  }

  return (
    <div className="min-h-screen bg-light-surface text-slate-ink">
      {/* Sticky header */}
      <header className="sticky top-0 z-30 bg-crisp-white border-b border-mint-border">
        <div className="max-w-3xl mx-auto px-4 py-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-border bg-crisp-white text-slate-muted"
              aria-label="Back"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="text-center flex-1">
              <p className="text-sm font-extrabold text-slate-ink">Input Store</p>
              <p className="text-[10px] text-slate-muted">విత్తనాలు & ఎరువులు</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative h-9 w-9 inline-flex items-center justify-center rounded-full border border-slate-border bg-crisp-white text-slate-muted"
                aria-label="Cart"
              >
                <ShoppingCart className="h-4 w-4" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-leaf-green text-on-leaf-green text-[9px] font-bold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
                className="h-9 px-3 rounded-full border border-slate-border bg-crisp-white text-xs font-bold text-slate-ink"
              >
                {lang === 'te' ? 'EN' : 'TE'}
              </button>
            </div>
          </div>

          {/* Location bar */}
          <div className="flex items-center gap-2 rounded-xl bg-mint-surface border border-mint-border px-3 py-2">
            <MapPin className="h-4 w-4 text-leaf-green shrink-0" />
            <span className="text-xs font-bold text-slate-ink truncate flex-1">
              {location || t('లొకేషన్ లేదు', 'No location')}
            </span>
            <span className="text-[10px] font-bold text-leaf-green shrink-0">
              {shopCount} {t('ధృవీకరించిన షాపులు', 'verified shops')}
            </span>
            <button
              type="button"
              onClick={handleGPS}
              className="h-7 px-2 rounded-full bg-leaf-green text-on-leaf-green text-[10px] font-bold inline-flex items-center gap-1 shrink-0"
            >
              <Navigation className="h-3 w-3" />
              {t('GPS', 'GPS')}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Search + QR scan */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('శోధించండి', 'Search products')}
              className="w-full h-11 rounded-xl border border-slate-border pl-10 pr-3 text-slate-ink bg-crisp-white"
            />
          </div>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="h-11 px-4 rounded-xl bg-leaf-green text-on-leaf-green text-xs font-bold inline-flex items-center gap-2 shrink-0"
          >
            <QrCode className="h-4 w-4" />
            {t('Scan QR (నకిలీ గుర్తింపు)', 'Scan QR')}
          </button>
        </div>

        {/* Category filter carousel */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar">
          {CATEGORY_FILTERS.map((c) => {
            const active = category === c.key
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
                  active
                    ? 'bg-leaf-green text-on-leaf-green border-leaf-green'
                    : 'bg-crisp-white text-slate-ink border-slate-border'
                }`}
              >
                {lang === 'te' ? c.te : c.en}
              </button>
            )
          })}
        </div>

        {/* Error banner */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={fetchProducts}
              className="text-xs font-bold text-red-700 underline"
            >
              {t('మళ్లీ ప్రయత్నించండి', 'Retry')}
            </button>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl bg-crisp-white border border-mint-border p-4 space-y-3 animate-pulse">
                <div className="h-4 w-2/3 bg-mint-surface rounded" />
                <div className="h-3 w-1/3 bg-mint-surface rounded" />
                <div className="h-8 w-full bg-mint-surface rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && products.length === 0 && (
          <div className="text-center py-12 space-y-3">
            <div className="mx-auto h-14 w-14 rounded-full bg-mint-surface flex items-center justify-center text-leaf-green">
              <ShoppingCart className="h-7 w-7" />
            </div>
            <p className="text-slate-muted text-sm">
              {t('ప్రస్తుతం ఉత్పత్తులు లేవు.', 'No products available right now.')}
            </p>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-leaf-green text-on-leaf-green text-sm font-bold"
            >
              <Plus className="h-4 w-4" />
              {t('+ ఉత్పత్తి జోడించు', '+ Add Product')}
            </button>
          </div>
        )}

        {/* Product list */}
        {!loading && !error && products.length > 0 && (
          <div className="space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-crisp-white border border-mint-border p-4 space-y-2 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-ink">{p.name}</p>
                    <p className="text-xs text-slate-muted">
                      {p.brand ? `${p.brand} • ` : ''}
                      {p.category}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-leaf-green shrink-0">
                    ₹{p.price} / {p.unit}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  <span className="px-2 py-1 rounded-full bg-mint-surface text-leaf-green font-bold border border-mint-border">
                    {t('ధృవీకరించబడింది', 'Verified')}
                  </span>
                  {p.shop_name && (
                    <span className="text-slate-muted">
                      {t('షాపు', 'Shop')}: {p.shop_name}
                    </span>
                  )}
                  {p.location && <span className="text-slate-muted">{p.location}</span>}
                  <span className="text-slate-muted">
                    {t('స్టాక్', 'Stock')}: {p.stock_count}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => addToCart(p)}
                  className="w-full h-10 rounded-full bg-leaf-green text-on-leaf-green text-xs font-bold"
                >
                  {t('కార్టుకు జోడించు', 'Add to Cart')}
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="w-full h-10 rounded-full border border-dashed border-mint-border text-leaf-green text-xs font-bold"
            >
              + {t('ఉత్పత్తి జోడించు', 'Add Product')}
            </button>
          </div>
        )}
      </main>

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-crisp-white h-full flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-mint-border">
              <p className="text-sm font-extrabold text-slate-ink">{t('కార్ట్', 'Cart')}</p>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-slate-border"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 && (
                <p className="text-center text-slate-muted text-sm">{t('కార్ట్ ఖాళీ', 'Cart is empty')}</p>
              )}
              {cart.map((c) => (
                <div key={c.product.id} className="rounded-xl border border-mint-border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-ink">{c.product.name}</p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(c.product.id)}
                      className="text-red-600 text-xs"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQty(c.product.id, -1)}
                        className="h-7 w-7 rounded-full border border-slate-border inline-flex items-center justify-center"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-sm font-bold">{c.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(c.product.id, 1)}
                        className="h-7 w-7 rounded-full border border-slate-border inline-flex items-center justify-center"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-sm font-extrabold text-leaf-green">
                      ₹{c.product.price * c.quantity}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-mint-border space-y-3">
              <div className="flex items-center justify-between text-sm font-bold text-slate-ink">
                <span>{t('మొత్తం', 'Total')}</span>
                <span className="text-leaf-green">₹{cartTotal}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false)
                  setCheckoutOpen(true)
                }}
                disabled={cart.length === 0}
                className="w-full h-12 rounded-full bg-leaf-green text-on-leaf-green font-bold disabled:opacity-50"
              >
                {t('చెక్‌అవుట్', 'Checkout')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-crisp-white shadow-lg border border-mint-border p-5 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-slate-ink">{t('చెక్‌అవుట్', 'Checkout')}</p>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-slate-border"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {cart.map((c) => (
                <div key={c.product.id} className="flex items-center justify-between text-xs">
                  <span className="text-slate-ink">
                    {c.product.name} × {c.quantity}
                  </span>
                  <span className="font-bold text-leaf-green">₹{c.product.price * c.quantity}</span>
                </div>
              ))}
              <div className="flex items-center justify-between text-sm font-bold border-t border-mint-border pt-2">
                <span>{t('మొత్తం', 'Total')}</span>
                <span className="text-leaf-green">₹{cartTotal}</span>
              </div>
            </div>
            <input
              value={farmerPhone}
              onChange={(e) => setFarmerPhone(e.target.value)}
              placeholder={t('రైతు ఫోన్ నంబర్', 'Farmer phone number')}
              className="w-full h-11 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
            />
            <input
              value={farmerLocation}
              onChange={(e) => setFarmerLocation(e.target.value)}
              placeholder={t('రైతు లొకేషన్', 'Farmer location')}
              className="w-full h-11 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`flex-1 h-9 rounded-full text-xs font-bold border ${
                  paymentMethod === 'COD'
                    ? 'bg-leaf-green text-on-leaf-green border-leaf-green'
                    : 'bg-crisp-white text-slate-ink border-slate-border'
                }`}
              >
                COD
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('UPI')}
                className={`flex-1 h-9 rounded-full text-xs font-bold border ${
                  paymentMethod === 'UPI'
                    ? 'bg-leaf-green text-on-leaf-green border-leaf-green'
                    : 'bg-crisp-white text-slate-ink border-slate-border'
                }`}
              >
                UPI
              </button>
            </div>
            <button
              type="button"
              onClick={placeOrder}
              disabled={placing || cart.length === 0}
              className="w-full h-12 rounded-full bg-leaf-green text-on-leaf-green font-bold disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {placing && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('ఆర్డర్ చేయండి', 'Place Order')}
            </button>
          </div>
        </div>
      )}

      {/* Add product modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-crisp-white shadow-lg border border-mint-border p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-slate-ink">
                {t('+ ఉత్పత్తి జోడించు', '+ Add Product')}
              </p>
              <button
                type="button"
                onClick={() => {
                  resetAddForm()
                  setAddOpen(false)
                }}
                className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-slate-border"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {addFormError && (
              <p className="text-xs text-red-600 bg-red-50 rounded-lg border border-red-200 p-2">{addFormError}</p>
            )}
            <input
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              placeholder={t('పేరు / Name', 'Name')}
              className="w-full h-10 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
            />
            <select
              value={addCategory}
              onChange={(e) => setAddCategory(e.target.value as ProductCategory)}
              className="w-full h-10 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
            >
              {ADD_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              value={addBrand}
              onChange={(e) => setAddBrand(e.target.value)}
              placeholder={t('బ్రాండ్ / Brand', 'Brand')}
              className="w-full h-10 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={addPrice}
                onChange={(e) => setAddPrice(e.target.value)}
                placeholder={t('ధర ₹', 'Price ₹')}
                type="number"
                className="h-10 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
              />
              <input
                value={addUnit}
                onChange={(e) => setAddUnit(e.target.value)}
                placeholder={t('యూనిట్', 'Unit')}
                className="h-10 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
              />
            </div>
            <input
              value={addStock}
              onChange={(e) => setAddStock(e.target.value)}
              placeholder={t('స్టాక్ కౌంట్', 'Stock count')}
              type="number"
              className="w-full h-10 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
            />
            <input
              value={addQr}
              onChange={(e) => setAddQr(e.target.value)}
              placeholder={t('ధృవీకరించిన QR కోడ్', 'Verified QR code')}
              className="w-full h-10 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
            />
            <input
              value={addShop}
              onChange={(e) => setAddShop(e.target.value)}
              placeholder={t('షాపు పేరు', 'Shop name')}
              className="w-full h-10 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
            />
            <input
              value={addLocation}
              onChange={(e) => setAddLocation(e.target.value)}
              placeholder={t('లొకేషన్', 'Location')}
              className="w-full h-10 rounded-xl border border-slate-border px-3 text-slate-ink bg-crisp-white"
            />
            <button
              type="button"
              onClick={handleAddProduct}
              disabled={addSaving}
              className="w-full h-11 rounded-full bg-leaf-green text-on-leaf-green font-bold disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {addSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('సేవ్', 'Save')}
            </button>
          </div>
        </div>
      )}

      {/* Receipt modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-crisp-white shadow-lg border border-mint-border p-5 space-y-3">
            <div className="flex items-center gap-2 text-leaf-green font-bold">
              <CheckCircle2 className="h-5 w-5" />
              {t('ఆర్డర్ విజయవంతం', 'Order Placed')}
            </div>
            <p className="text-xs text-slate-muted">Order ID: {receipt.id}</p>
            <p className="text-xs text-slate-muted">
              {t('మొత్తం', 'Total')}: ₹{receipt.total}
            </p>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="w-full h-10 rounded-full bg-leaf-green text-on-leaf-green text-xs font-bold"
            >
              {t('సరే', 'OK')}
            </button>
          </div>
        </div>
      )}

      <QrScannerModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
  )
}