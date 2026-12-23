'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { useCartStore } from '@/stores/cart-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Search, Plus, Loader2, RefreshCw, Sprout, Star, MessageCircle, Phone, MapPin } from 'lucide-react'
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

export default function MarketplacePage() {
  const t = useI18nStore((s) => s.t)
  const lang = useI18nStore((s) => s.lang)
  const { addItem } = useCartStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<'all' | CropCategoryKey>('all')
  const [sortBy, setSortBy] = useState<string>('newest')
  const [crops, setCrops] = useState<MarketplaceCrop[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCrop, setSelectedCrop] = useState<MarketplaceCrop | null>(null)

  const loadCrops = useCallback(async () => {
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
    loadCrops()
  }, [loadCrops])

  // Real-time updates for the crops table.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const channel = supabase
      .channel('marketplace-crops')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'crops' }, () => {
        loadCrops()
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadCrops])

  const filteredCrops = useMemo(() => {
    let result = [...crops]

    const q = searchQuery.trim().toLowerCase()
    if (q) {
      result = result.filter(
        (c) =>
          c.crop_name.toLowerCase().includes(q) ||
          c.village.toLowerCase().includes(q),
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
    console.log("Cart item:", item)
    notify(
      lang === 'te' ? 'కార్టుకు చేర్చబడింది' : 'Added to cart',
      lang === 'te' ? `${crop.crop_name} కార్టుకు చేర్చబడింది.` : `${crop.crop_name} was added to your cart.`,
      'success',
    )
  }

  const getContactLinks = (crop: MarketplaceCrop) => {
    const qty = Number(crop.quantity_kg) || 0
    const message =
      lang === 'te'
        ? `నమస్కారం, నేను ${crop.crop_name} (${qty} కిలోలు) కొనాలనుకుంటున్నాను.`
        : `Hello, I want to buy ${crop.crop_name} (${qty} kg).`
    return {
      whatsapp: buildWhatsAppUrl(crop.farmer_phone, message),
      call: buildTelUrl(crop.farmer_phone),
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{t('marketplace')}</h1>
          <p className="text-muted-foreground">{t('discoverFreshProduce')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadCrops} disabled={loading}>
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
              lang === 'te'
                ? 'పంట లేదా గ్రామం శోధించండి...'
                : 'Search crop or village...'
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
          <Button variant="outline" size="sm" onClick={loadCrops}>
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
                    {crop.farmer_display_name}
                    {crop.village ? ` — ${crop.village}` : ''}
                  </p>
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
                  {(() => {
                    const { whatsapp, call } = getContactLinks(crop)
                    if (!whatsapp || !call) return null
                    return (
                      <div className="grid w-full grid-cols-2 gap-2">
                        <a
                          href={whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-green-200 bg-green-50 px-2 text-xs font-medium text-green-700 transition-colors hover:bg-green-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                        <a
                          href={call}
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {lang === 'te' ? 'కాల్' : 'Call'}
                        </a>
                      </div>
                    )
                  })()}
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
            const category = CATEGORY_OPTIONS.find((c) => c.value === selectedCrop.category_key)
            const categoryLabel = category ? (lang === 'te' ? category.te : category.en) : ''
            const { whatsapp, call } = getContactLinks(selectedCrop)
            return (
              <>
                <div className="h-56 w-full bg-gray-100 flex items-center justify-center overflow-hidden rounded-t-lg relative">
                  {selectedCrop.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedCrop.image_url}
                      alt={selectedCrop.crop_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-7xl" aria-hidden="true">
                      {CATEGORY_EMOJI[selectedCrop.category_key]}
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
                      <span>{selectedCrop.crop_name}</span>
                      <span className="flex items-center gap-1 text-sm font-medium text-gray-700">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        {Number(selectedCrop.average_rating || 0).toFixed(1)} ({selectedCrop.review_count || 0})
                      </span>
                    </DialogTitle>
                  </DialogHeader>
                  <p className="text-sm text-muted-foreground">
                    {selectedCrop.farmer_display_name}
                    {selectedCrop.village ? ` — ${selectedCrop.village}` : ''}
                  </p>
                  {selectedCrop.village && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {selectedCrop.village}
                    </p>
                  )}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-2xl font-bold text-farmer-600">
                        {formatCurrency(Number(selectedCrop.price_per_kg))}
                      </span>
                      <span className="text-sm text-muted-foreground">/kg</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {t('stockCount')} {Number(selectedCrop.quantity_kg)} kg
                    </span>
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => handleAddToCart(selectedCrop)}
                    disabled={Number(selectedCrop.quantity_kg) === 0}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t('addToCart')}
                  </Button>
                  {(whatsapp || call) && (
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
                    </div>
                  )}
                </div>
              </>
            )
          })()}
        </DialogContent>
      </Dialog>
    </div>
  )
}
