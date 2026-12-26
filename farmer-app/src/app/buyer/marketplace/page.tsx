'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { useCartStore } from '@/stores/cart-store'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Search, Plus, Loader2, RefreshCw, Sprout, Star, MessageCircle, Phone, MapPin, Navigation, ShoppingBag } from 'lucide-react'
import { Product, ProductCategory } from '@/types'
import { formatCurrency } from '@/lib/utils'
import { fetchMarketplaceCrops, type CropCategoryKey, type MarketplaceCrop } from '@/lib/crops'
import { buildTelUrl, buildWhatsAppUrl } from '@/lib/contact'
import { supabase } from '@/lib/supabase'
import { notify } from '@/lib/notify'

const CATEGORY_OPTIONS: { value: 'all' | CropCategoryKey; en: string; te: string }[] = [
  { value: 'all', en: 'All', te: 'అన్నీ' },
  { value: 'vegetables', en: 'Vegetables', te: 'కూరగాయలు' },
  { value: 'fruits', en: 'Fruits', te: 'పండ్లు' },
  { value: 'grains', en: 'Grains', te: 'ధాన్యాలు' },
  { value: 'spices', en: 'Spices', te: 'మసాలాలు' },
  { value: 'others', en: 'Others', te: 'ఇతరాలు' },
]

const CATEGORY_EMOJI: Record<CropCategoryKey, string> = {
  vegetables: '🥬',
  fruits: '🍎',
  grains: '🌾',
  spices: '🌶️',
  others: '🧺',
}

type MandiRecord = {
  commodity: string
  modal_price_per_kg?: number
  price_per_kg?: number
  modal_price?: number
}

type BuyerCoords = { lat: number; lng: number } | null

function cropToProduct(crop: MarketplaceCrop): Product {
  const created = crop.created_at ? new Date(crop.created_at) : new Date()
  return {
    id: String(crop.id),
    name: crop.crop_name,
    description: crop.category || '',
    category: 'OTHER' as ProductCategory,
    price: Number(crop.price_per_kg) || 0,
    quantityStock: Number(crop.quantity_kg) || 0,
    unit: 'kg',
    images: [],
    farmerId: crop.farmer_id || '',
    farmer: {
      id: crop.farmer_id || '',
      email: '',
      name: crop.farmer_display_name,
      role: 'FARMER',
      address: crop.village,
      createdAt: created,
      updatedAt: created,
      isVerified: true,
      rating: 0,
      totalSales: 0,
    },
    isOrganic: false,
    isAvailable: true,
    rating: 0,
    totalReviews: 0,
    createdAt: created,
    updatedAt: new Date(),
  }
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const toRad = (v: number) => (v * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function mandiPerKg(record: MandiRecord): number {
  if (typeof record.modal_price_per_kg === 'number') return record.modal_price_per_kg
  if (typeof record.price_per_kg === 'number') return record.price_per_kg
  if (typeof record.modal_price === 'number') return Math.round((record.modal_price / 100) * 100) / 100
  return 0
}

function findMandiPrice(cropName: string, records: MandiRecord[]): number | null {
  const needle = cropName.trim().toLowerCase()
  if (!needle) return null
  for (const r of records) {
    const commodity = String(r.commodity || '').trim().toLowerCase()
    if (!commodity) continue
    if (commodity === needle) return mandiPerKg(r)
    if (commodity.includes(needle) || needle.includes(commodity)) return mandiPerKg(r)
  }
  return null
}

function listingCoords(crop: MarketplaceCrop): { lat: number; lng: number } | null {
  const lat = crop.lat ?? crop.latitude
  const lng = crop.lng ?? crop.longitude
  if (typeof lat === 'number' && Number.isFinite(lat) && typeof lng === 'number' && Number.isFinite(lng)) {
    return { lat, lng }
  }
  return null
}

function mapsUrl(crop: MarketplaceCrop): string {
  const coords = listingCoords(crop)
  if (coords) {
    return `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`
  }
  const q = [crop.village, crop.district].filter(Boolean).join(', ')
  if (q) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
  return ''
}

export default function MarketplacePage() {
  const t = useI18nStore((s) => s.t)
  const lang = useI18nStore((s) => s.lang)
  const { addItem } = useCartStore()
  const user = useAuthStore((s) => s.user)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<'all' | CropCategoryKey>('all')
  const [sortBy, setSortBy] = useState<string>('newest')
  const [crops, setCrops] = useState<MarketplaceCrop[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCrop, setSelectedCrop] = useState<MarketplaceCrop | null>(null)
  const [mandiRecords, setMandiRecords] = useState<MandiRecord[]>([])
  const [buyerCoords, setBuyerCoords] = useState<BuyerCoords>(null)

  const [directOrderCrop, setDirectOrderCrop] = useState<MarketplaceCrop | null>(null)
  const [orderReceipt, setOrderReceipt] = useState<{ id: string; code: string } | null>(null)
  const [orderQty, setOrderQty] = useState('1')
  const [placingOrder, setPlacingOrder] = useState(false)

  const loadLiveMarketplace = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchMarketplaceCrops()
      setCrops(data)
    } catch (err) {
      console.error('Marketplace load error:', err)
      setError(err instanceof Error ? err.message : 'Could not load crops')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadLiveMarketplace()
  }, [loadLiveMarketplace])

  // Real-time updates for the crops table.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const channel = supabase
      .channel('marketplace-crops')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'crops' }, () => {
        loadLiveMarketplace()
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadLiveMarketplace])

  // Load live mandi wholesale prices (Agmarknet route).
  useEffect(() => {
    let active = true
    const loadMandi = async () => {
      try {
        const params = new URLSearchParams()
        params.set('state', 'Andhra Pradesh')
        const res = await fetch(`/api/mandi?${params.toString()}`, { cache: 'no-store' })
        const data = await res.json().catch(() => null)
        if (!active) return
        if (res.ok && data && Array.isArray(data.records)) {
          setMandiRecords(data.records as MandiRecord[])
        }
      } catch (err) {
        console.warn('mandi price load error:', err)
      }
    }
    loadMandi()
    return () => {
      active = false
    }
  }, [])

  // Buyer coordinates (for distance badge) when available.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => setBuyerCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
    )
  }, [])

  const filteredCrops = useMemo(() => {
    let result = [...crops]

    const q = searchQuery.trim().toLowerCase()
    if (q) {
      result = result.filter(
        (c) => c.crop_name.toLowerCase().includes(q) || c.village.toLowerCase().includes(q),
      )
    }

    if (selectedCategory !== 'all') {
      result = result.filter((c) => c.category_key === selectedCategory)
    }

    switch (sortBy) {
      case 'price-low':
        result.sort((a, b) => Number(a.price_per_kg) - Number(b.price_per_kg))
        break
      case 'price-high':
        result.sort((a, b) => Number(b.price_per_kg) - Number(a.price_per_kg))
        break
      case 'newest':
      default:
        result.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        )
        break
    }

    return result
  }, [crops, searchQuery, selectedCategory, sortBy])

  const handleAddToCart = (crop: MarketplaceCrop) => {
    const item = cropToProduct(crop)
    addItem(item)
    console.log('Cart item:', item)
    notify(
      lang === 'te' ? 'కార్టుకు చేర్చబడింది' : 'Added to cart',
      lang === 'te' ? `${crop.crop_name} కార్టుకు చేర్చబడింది.` : `${crop.crop_name} was added to your cart.`,
      'success',
    )
  }

  const getContactLinks = (crop: MarketplaceCrop) => {
    const qty = Number(crop.quantity_kg) || 0
    const price = Number(crop.price_per_kg) || 0
    const message =
      lang === 'te'
        ? `నమస్కారం, నేను ${crop.crop_name} (${qty} కిలోలు) కొనాలనుకుంటున్నాను. ధర: ₹${price}/kg.`
        : `Hello, I want to buy ${crop.crop_name} (${qty} kg) at ₹${price}/kg.`
    return {
      whatsapp: buildWhatsAppUrl(crop.farmer_phone, message),
      call: buildTelUrl(crop.farmer_phone),
    }
  }

  const placeRealOrder = async () => {
    if (!directOrderCrop) return
    const crop = directOrderCrop
    const qty = Math.max(1, parseFloat(orderQty) || 1)
    const price = Number(crop.price_per_kg) || 0
    setPlacingOrder(true)
    try {
      const buyerId =
        user?.id ||
        (() => {
          try {
            const raw = localStorage.getItem('ff_user')
            if (raw) {
              const parsed = JSON.parse(raw)
              return parsed?.id || parsed?.phone || parsed?.email || parsed?.name
            }
          } catch {
            return undefined
          }
          return undefined
        })()

      const ffUser = (() => { try { return JSON.parse(localStorage.getItem('ff_user') || '{}') } catch { return {} } })()
      const buyerName = ffUser?.name || user?.name || 'Buyer'
      const buyerEmail = user?.email || ffUser?.email || undefined
      const buyerPhone = ffUser?.phone || user?.phone || undefined

      const row = {
        crop_id: String(crop.id),
        buyer_id: buyerId,
        farmer_id: crop.farmer_id || '',
        quantity: qty,
        quantity_kg: qty,
        total_price: price * qty,
        total_amount: price * qty,
        status: 'Pending',
        delivery_address: crop.village || '',
        crop_name: crop.crop_name,
        farmer_name: crop.farmer_display_name,
        buyer_name: buyerName,
        buyer_phone: buyerPhone,
        village: crop.village,
        price_per_kg: price,
        farmer_phone: crop.farmer_phone,
      }

      const { data: { session: sm } } = await supabase.auth.getSession()
      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(sm?.access_token ? { Authorization: `Bearer ${sm.access_token}` } : {}) },
        body: JSON.stringify({
          buyerId,
          buyerEmail,
          buyerName,
          rows: [row],
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Could not place order')
      }

      const dbOrder = Array.isArray(data.orders) ? data.orders[0] : null
      const shortCode = dbOrder?.order_code
        ? `#${dbOrder.order_code}`
        : dbOrder?.id
        ? `#FF-2026-${String(dbOrder.id).slice(-4).toUpperCase()}`
        : ''

      setOrderReceipt({ id: String(dbOrder?.id || ''), code: shortCode })

      notify(
        lang === 'te' ? 'ఆర్డర్ ప్లేస్ అయ్యింది' : 'Order placed',
        lang === 'te'
          ? `${crop.crop_name} ఆర్డర్ విజయవంతంగా ప్లేస్ అయ్యింది.`
          : `${crop.crop_name} order placed successfully.`,
        'success',
      )
      setDirectOrderCrop(null)
    } catch (err) {
      console.error('Direct order error:', err)
      notify(
        lang === 'te' ? 'ఆర్డర్ విఫలమైంది' : 'Order failed',
        err instanceof Error ? err.message : 'Could not place order',
        'error',
      )
    } finally {
      setPlacingOrder(false)
    }
  }

  const renderPriceStrip = (crop: MarketplaceCrop) => {
    const mandiPrice = findMandiPrice(crop.crop_name, mandiRecords)
    const farmerPrice = Number(crop.price_per_kg) || 0
    if (mandiPrice !== null && mandiPrice > 0) {
      const diff = mandiPrice - farmerPrice
      return (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-amber-800">
              మండి హోల్‌సేల్ ధర (Wholesale Price): ₹{mandiPrice.toFixed(2)}/kg
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-emerald-700">
              రైతు డైరెక్ట్ ధర (Farmer Direct): ₹{farmerPrice.toFixed(2)}/kg
            </span>
          </div>
          {diff > 0 && (
            <p className="text-[11px] font-bold text-emerald-700">
              {lang === 'te'
                ? `మండి కంటే ₹${diff.toFixed(2)}/kg తక్కువ — దళారులు లేరు`
                : `Save ₹${diff.toFixed(2)}/kg vs mandi wholesale — no middlemen`}
            </p>
          )}
        </div>
      )
    }
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-bold text-emerald-700">
        దళారులు లేరు — 100% నేరుగా రైతుకే (No Middlemen — Direct from Farmer)
      </div>
    )
  }

  const renderDistanceBadge = (crop: MarketplaceCrop) => {
    const coords = listingCoords(crop)
    if (!coords || !buyerCoords) return null
    const km = haversineKm(buyerCoords.lat, buyerCoords.lng, coords.lat, coords.lng)
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
        <Navigation className="h-3 w-3" />
        {km.toFixed(1)} km
      </span>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{t('marketplace')}</h1>
          <p className="text-muted-foreground">{t('discoverFreshProduce')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadLiveMarketplace} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          {lang === 'te' ? 'రిఫ్రెష్' : 'Refresh'}
        </Button>
      </div>

      {/* Search and sort */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder={
              lang === 'te' ? 'పంట లేదా గ్రామం శోధించండి...' : 'Search crop or village...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue placeholder={t('sortBy')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">{t('newestFirst')}</SelectItem>
            <SelectItem value="price-low">{t('priceLowToHigh')}</SelectItem>
            <SelectItem value="price-high">{t('priceHighToLow')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Category filter pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible sm:pb-0 sm:mx-0 sm:px-0">
        {CATEGORY_OPTIONS.map((cat) => {
          const active = selectedCategory === cat.value
          return (
            <button
              key={cat.value}
              type="button"
              onClick={() => setSelectedCategory(cat.value)}
              aria-pressed={active}
              className={`shrink-0 rounded-full px-4 py-2 sm:py-1.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-farmer-600 text-white shadow-sm'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-farmer-50 hover:border-farmer-300'
              }`}
            >
              {lang === 'te' ? cat.te : cat.en}
            </button>
          )
        })}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12 gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>{lang === 'te' ? 'పంటలు లోడ్ అవుతున్నాయి...' : 'Loading crops...'}</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-3 flex-wrap">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={loadLiveMarketplace}>
            {lang === 'te' ? 'మళ్లీ ప్రయత్నించండి' : 'Try again'}
          </Button>
        </div>
      )}

      {/* Crop grid */}
      {!loading && !error && (
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
          {filteredCrops.map((crop) => {
            const category = CATEGORY_OPTIONS.find((c) => c.value === crop.category_key)
            const categoryLabel = category ? (lang === 'te' ? category.te : category.en) : ''
            const { whatsapp, call } = getContactLinks(crop)
            const maps = mapsUrl(crop)
            return (
              <Card key={String(crop.id)} className="group hover:shadow-lg transition-all duration-200">
                <div
                  className="aspect-[4/3] sm:aspect-square bg-gray-100 rounded-t-lg overflow-hidden relative flex items-center justify-center cursor-pointer"
                  onClick={() => setSelectedCrop(crop)}
                >
                  {crop.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={crop.image_url}
                      alt={crop.crop_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-6xl" aria-hidden="true">
                      {CATEGORY_EMOJI[crop.category_key]}
                    </span>
                  )}
                  {categoryLabel && (
                    <Badge className="absolute top-2 left-2 bg-green-100 text-green-800">
                      {categoryLabel}
                    </Badge>
                  )}
                  {Number(crop.quantity_kg) === 0 && (
                    <Badge className="absolute top-2 right-2 bg-red-100 text-red-800">
                      {t('outOfStock')}
                    </Badge>
                  )}
                </div>
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3
                      className="font-semibold text-lg line-clamp-1 cursor-pointer hover:text-farmer-700"
                      onClick={() => setSelectedCrop(crop)}
                    >
                      {crop.crop_name}
                    </h3>
                    <span className="flex items-center gap-1 text-sm font-medium text-gray-700 shrink-0">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      {Number(crop.average_rating || 0).toFixed(1)}
                      <span className="text-xs text-muted-foreground">({crop.review_count || 0})</span>
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                    రైతు: {crop.farmer_display_name} | ఊరు: {crop.village || '—'}
                  </p>
                  {crop.farmer_verified && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 mb-2">
                      Verified Farmer ✓
                    </span>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {renderDistanceBadge(crop)}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div>
                      <span className="text-2xl font-bold text-farmer-600">
                        {formatCurrency(Number(crop.price_per_kg))}
                      </span>
                      <span className="text-sm text-muted-foreground">/kg</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {t('stockCount')} {Number(crop.quantity_kg)} kg
                    </span>
                  </div>
                  <div className="mt-2">{renderPriceStrip(crop)}</div>
                </CardContent>
                <CardFooter className="p-3 sm:p-4 pt-0 flex flex-col gap-2">
                  <Button
                    className="w-full h-11 sm:h-10"
                    onClick={() => handleAddToCart(crop)}
                    disabled={Number(crop.quantity_kg) === 0}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t('addToCart')}
                  </Button>
                  <Button
                    className="w-full h-11 sm:h-10 bg-emerald-700 hover:bg-emerald-800 text-white"
                    onClick={() => {
                      setDirectOrderCrop(crop)
                      setOrderQty('1')
                    }}
                    disabled={Number(crop.quantity_kg) === 0}
                  >
                    <ShoppingBag className="h-4 w-4 mr-2" />
                    Direct Order (నేరుగా ఆర్డర్ చేయండి)
                  </Button>
                  {(whatsapp || maps) && (
                    <div className="grid w-full grid-cols-2 gap-2">
                      {whatsapp && (
                        <a
                          href={whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-green-200 bg-green-50 px-2 text-xs font-medium text-green-700 transition-colors hover:bg-green-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      )}
                      {maps && (
                        <a
                          href={maps}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          {lang === 'te' ? 'మ్యాప్' : 'Map'}
                        </a>
                      )}
                    </div>
                  )}
                </CardFooter>
              </Card>
            )
          })}
        </div>
      )}

      {!loading && !error && filteredCrops.length === 0 && (
        <div className="text-center py-12">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-farmer-50 text-farmer-600">
            <Sprout className="h-7 w-7" />
          </div>
          {crops.length === 0 ? (
            <>
              <p className="text-muted-foreground">
                {lang === 'te'
                  ? 'పంటలు ఇంకా జాబితాలో లేవు. రైతులు పంటలు జోడించాక ఇక్కడ కనిపిస్తాయి.'
                  : 'No crops are listed yet. They will appear here once farmers add crops.'}
              </p>
            </>
          ) : (
            <>
              <p className="text-muted-foreground">{t('noProductsMatching')}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {lang === 'te'
                  ? 'శోధన పదం లేదా వర్గాన్ని మార్చి మళ్లీ ప్రయత్నించండి.'
                  : 'Try a different search word or category.'}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedCategory('all')
                  setSortBy('newest')
                }}
              >
                {lang === 'te' ? 'ఫిల్టర్లు క్లియర్ చేయండి' : 'Clear filters'}
              </Button>
            </>
          )}
        </div>
      )}

      {/* Crop detail dialog */}
      <Dialog open={!!selectedCrop} onOpenChange={(open) => !open && setSelectedCrop(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto p-0">
          {selectedCrop && (() => {
            const crop = selectedCrop
            const category = CATEGORY_OPTIONS.find((c) => c.value === crop.category_key)
            const categoryLabel = category ? (lang === 'te' ? category.te : category.en) : ''
            const { whatsapp, call } = getContactLinks(crop)
            const maps = mapsUrl(crop)
            return (
              <>
                <div className="h-56 w-full bg-gray-100 flex items-center justify-center overflow-hidden rounded-t-lg relative">
                  {crop.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={crop.image_url}
                      alt={crop.crop_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-7xl" aria-hidden="true">
                      {CATEGORY_EMOJI[crop.category_key]}
                    </span>
                  )}
                  {categoryLabel && (
                    <Badge className="absolute top-3 left-3 bg-green-100 text-green-800">
                      {categoryLabel}
                    </Badge>
                  )}
                </div>
                <div className="p-5 space-y-3">
                  <DialogHeader>
                    <DialogTitle className="flex items-center justify-between gap-2 pr-6">
                      <span>{crop.crop_name}</span>
                      <span className="flex items-center gap-1 text-sm font-medium text-gray-700">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        {Number(crop.average_rating || 0).toFixed(1)} ({crop.review_count || 0})
                      </span>
                    </DialogTitle>
                  </DialogHeader>
                  <p className="text-sm text-muted-foreground">
                    రైతు: {crop.farmer_display_name} | ఊరు: {crop.village || '—'}
                  </p>
                  {crop.farmer_verified && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Verified Farmer ✓
                    </span>
                  )}
                  {crop.village && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {crop.village}
                      {renderDistanceBadge(crop)}
                    </p>
                  )}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-2xl font-bold text-farmer-600">
                        {formatCurrency(Number(crop.price_per_kg))}
                      </span>
                      <span className="text-sm text-muted-foreground">/kg</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {t('stockCount')} {Number(crop.quantity_kg)} kg
                    </span>
                  </div>
                  <div>{renderPriceStrip(crop)}</div>
                  <Button
                    className="w-full"
                    onClick={() => handleAddToCart(crop)}
                    disabled={Number(crop.quantity_kg) === 0}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t('addToCart')}
                  </Button>
                  <Button
                    className="w-full bg-emerald-700 hover:bg-emerald-800 text-white"
                    onClick={() => {
                      setSelectedCrop(null)
                      setDirectOrderCrop(crop)
                      setOrderQty('1')
                    }}
                    disabled={Number(crop.quantity_kg) === 0}
                  >
                    <ShoppingBag className="h-4 w-4 mr-2" />
                    Direct Order (నేరుగా ఆర్డర్ చేయండి)
                  </Button>
                  {(whatsapp || call || maps) && (
                    <div className="grid grid-cols-2 gap-2">
                      {whatsapp && (
                        <a
                          href={whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-green-200 bg-green-50 px-3 text-sm font-medium text-green-700 transition-colors hover:bg-green-100"
                        >
                          <MessageCircle className="h-4 w-4" />
                          WhatsApp
                        </a>
                      )}
                      {call && (
                        <a
                          href={call}
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100"
                        >
                          <Phone className="h-4 w-4" />
                          {lang === 'te' ? 'కాల్' : 'Call'}
                        </a>
                      )}
                      {maps && (
                        <a
                          href={maps}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
                        >
                          <MapPin className="h-4 w-4" />
                          {lang === 'te' ? 'మ్యాప్' : 'Map'}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </>
            )
          })()}
        </DialogContent>
      </Dialog>

      {/* Direct order dialog */}
      <Dialog open={!!directOrderCrop} onOpenChange={(open) => !open && setDirectOrderCrop(null)}>
        <DialogContent className="max-w-md rounded-2xl border-gray-100 bg-white">
          <DialogHeader>
            <DialogTitle>
              {lang === 'te' ? 'నేరుగా ఆర్డర్ చేయండి' : 'Direct Order'}
              {directOrderCrop ? ` · ${directOrderCrop.crop_name}` : ''}
            </DialogTitle>
          </DialogHeader>
          {directOrderCrop && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                రైతు: {directOrderCrop.farmer_display_name} | ఊరు: {directOrderCrop.village || '—'}
              </p>
              <div>
                <label className="text-xs text-gray-600">
                  {lang === 'te' ? 'పరిమాణం (kg)' : 'Quantity (kg)'}
                </label>
                <Input
                  type="number"
                  value={orderQty}
                  onChange={(e) => setOrderQty(e.target.value)}
                  className="mt-1"
                  min={1}
                />
                <p className="mt-1 text-xs text-gray-500">
                  {lang === 'te' ? 'మొత్తం' : 'Total'}: ₹
                  {(
                    (Number(directOrderCrop.price_per_kg) || 0) *
                    (parseFloat(orderQty) || 0)
                  ).toFixed(0)}
                </p>
              </div>
              <Button
                type="button"
                className="w-full"
                onClick={placeRealOrder}
                disabled={placingOrder}
              >
                {placingOrder
                  ? lang === 'te'
                    ? 'ప్లేస్ చేస్తున్నాం...'
                    : 'Placing...'
                  : lang === 'te'
                  ? 'ఆర్డర్ చేయండి'
                  : 'Place Order'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Order confirmation modal */}
      {orderReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <p className="text-sm font-extrabold text-gray-900">{lang === 'te' ? 'ఆర్డర్ కన్ఫర్మేషన్' : 'Order Confirmation'}</p>
            <p className="text-xs text-gray-600">Order ID: {orderReceipt.code}</p>
            <button type="button" onClick={() => { window.location.href = '/orders' }} className="w-full h-10 rounded-full bg-[#1B4D3E] text-white text-xs font-bold">
              {lang === 'te' ? 'My Orders లో చూడండి' : 'View in My Orders'}
            </button>
            <button type="button" onClick={() => setOrderReceipt(null)} className="w-full h-10 rounded-full border border-gray-200 text-gray-700 text-xs font-bold">
              {lang === 'te' ? 'సరే' : 'OK'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
