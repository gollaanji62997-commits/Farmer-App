'use client'

import { useState, useMemo } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { useCartStore } from '@/stores/cart-store'
import { useOrderStore, seedProducts } from '@/stores/app-data-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search, Star, Leaf, Plus } from 'lucide-react'
import { Product, ProductCategory } from '@/types'
import { formatCurrency } from '@/lib/utils'
import Image from 'next/image'

const categories: { value: ProductCategory | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All Categories' },
  { value: 'VEGETABLES', label: 'Vegetables' },
  { value: 'FRUITS', label: 'Fruits' },
  { value: 'DAIRY', label: 'Dairy & Eggs' },
  { value: 'GRAINS', label: 'Grains & Bread' },
  { value: 'HONEY', label: 'Honey & Preserves' },
  { value: 'HERBS', label: 'Fresh Herbs' },
]

export default function MarketplacePage() {
  const t = useI18nStore((s) => s.t)
  const { addItem, items } = useCartStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'ALL'>('ALL')
  const [priceRange, setPriceRange] = useState<string>('all')
  const [sortBy, setSortBy] = useState<string>('rating')

  const products = useMemo(() => seedProducts, [])

  const filteredProducts = useMemo(() => {
    let result = [...products]

    if (searchQuery) {
      result = (Array.isArray(result) ? result : []).filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.description.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    }

    if (selectedCategory !== 'ALL') {
      result = (Array.isArray(result) ? result : []).filter((p) => p.category === selectedCategory)
    }

    if (priceRange !== 'all') {
      const [min, max] = priceRange.split('-').map(Number)
      result = (Array.isArray(result) ? result : []).filter((p) => p.price >= min && p.price <= (max || Infinity))
    }

    switch (sortBy) {
      case 'price-low':
        result.sort((a, b) => a.price - b.price)
        break
      case 'price-high':
        result.sort((a, b) => b.price - a.price)
        break
      case 'rating':
        result.sort((a, b) => b.rating - a.rating)
        break
      case 'newest':
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        break
    }

    return result
  }, [products, searchQuery, selectedCategory, priceRange, sortBy])

  const handleAddToCart = (product: Product) => {
    addItem(product)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{t('marketplace')}</h1>
        <p className="text-muted-foreground">{t('discoverFreshProduce')}</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder={t('searchProducts')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <Select
          value={selectedCategory}
          onValueChange={(v) => setSelectedCategory(v as ProductCategory | 'ALL')}
        >
          <SelectTrigger className="w-full lg:w-48">
            <SelectValue placeholder={t('category')} />
          </SelectTrigger>
          <SelectContent>
            {(Array.isArray(categories) ? categories : []).map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={priceRange} onValueChange={setPriceRange}>
          <SelectTrigger className="w-full lg:w-48">
            <SelectValue placeholder={t('priceRange')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">₹0 – ₹500+</SelectItem>
            <SelectItem value="0-50">Under ₹50</SelectItem>
            <SelectItem value="50-100">₹50 – ₹100</SelectItem>
            <SelectItem value="100-200">₹100 – ₹200</SelectItem>
            <SelectItem value="200-999">Over ₹200</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-full lg:w-48">
            <SelectValue placeholder={t('sortBy')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="rating">{t('topRated')}</SelectItem>
            <SelectItem value="price-low">{t('priceLowToHigh')}</SelectItem>
            <SelectItem value="price-high">{t('priceHighToLow')}</SelectItem>
            <SelectItem value="newest">{t('newestFirst')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {(Array.isArray(filteredProducts) ? filteredProducts : []).map((product) => (
          <Card key={product.id} className="group hover:shadow-lg transition-all duration-200">
            <div className="aspect-square bg-gray-100 rounded-t-lg overflow-hidden relative">
              {product.images[0] ? (
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  width={400}
                  height={400}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 text-4xl">
                  🥬
                </div>
              )}
              {product.isOrganic && (
                <Badge className="absolute top-2 left-2 bg-green-100 text-green-800">
                  <Leaf className="h-3 w-3 mr-1" />
                  {t('organicBadge')}
                </Badge>
              )}
              {product.quantityStock === 0 && (
                <Badge className="absolute top-2 right-2 bg-red-100 text-red-800">
                  {t('outOfStock')}
                </Badge>
              )}
            </div>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg mb-1 line-clamp-1">{product.name}</h3>
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-medium">{product.rating}</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                {product.description}
              </p>
              {product.farmer && (
                <p className="text-xs text-muted-foreground mb-2">
                  {product.farmer.name} — {product.farmer.address}
                </p>
              )}
              <div className="flex items-center justify-between mt-2">
                <div>
                  <span className="text-2xl font-bold text-farmer-600">
                    {formatCurrency(product.price)}
                  </span>
                  <span className="text-sm text-muted-foreground">/{product.unit}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {t('stockCount')} {product.quantityStock} {product.unit}
                </span>
              </div>
            </CardContent>
            <CardFooter className="p-4 pt-0">
              <Button
                className="w-full"
                onClick={() => handleAddToCart(product)}
                disabled={product.quantityStock === 0}
              >
                <Plus className="h-4 w-4 mr-2" />
                {t('addToCart')}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {(Array.isArray(filteredProducts) ? filteredProducts.length : 0) === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">{t('noProductsMatching')}</p>
        </div>
      )}
    </div>
  )
}
