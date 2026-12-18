'use client'

import { useState, useMemo, useEffect } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Search, Eye, Loader2, RefreshCw } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { fetchCrops } from '@/lib/crops'
import type { Crop } from '@/types'

export default function AdminProductsPage() {
  const t = useI18nStore((s) => s.t)
  const [crops, setCrops] = useState<Crop[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const list = await fetchCrops()
        if (active) setCrops(list)
      } catch (err) {
        console.error('admin products load error:', err)
        if (active) setLoadError(err instanceof Error ? err.message : 'Could not load crops')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [reloadKey])

  const products = useMemo(
    () =>
      crops.map((c) => ({
        id: String(c.id),
        name: c.crop_name,
        farmer: c.farmer_name || 'Farmer',
        price: Number(c.price_per_kg) || 0,
        category: c.category || '—',
        status: 'approved' as const,
        date: c.created_at ? new Date(c.created_at) : new Date(),
        image: c.image_url || null,
        quantity: Number(c.quantity_kg) || 0,
      })),
    [crops],
  )

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return products.filter((p) => {
      const matchesSearch = !q || p.name.toLowerCase().includes(q) || p.farmer.toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [products, searchQuery, statusFilter])

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId],
  )

  const statusBadgeVariant = (status: string): 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' => {
    if (status === 'approved') return 'success'
    if (status === 'flagged') return 'destructive'
    return 'warning'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">{t('productManagement')}</h1>
          <p className="text-muted-foreground">{t('reviewAndModerateProducts')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder={t('searchProductsAdmin')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder={t('status')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="flagged">Flagged</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading crops...
        </div>
      )}

      {!loading && loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </div>
      )}

      {!loading && !loadError && (
        <div className="space-y-4">
          {filteredProducts.map((product) => (
            <Card key={product.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                      {product.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-xl">📦</span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold">{product.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        by {product.farmer} | {product.category} | {product.quantity} kg
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="font-bold">{formatCurrency(product.price)}</p>
                    <Badge variant={statusBadgeVariant(product.status)}>{product.status}</Badge>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => setSelectedProductId(product.id)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {filteredProducts.length === 0 && (
            <p className="text-center text-muted-foreground py-8">{t('noData')}</p>
          )}
        </div>
      )}

      <Dialog open={!!selectedProductId} onOpenChange={() => setSelectedProductId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('productDetails')}</DialogTitle>
          </DialogHeader>
          {selectedProduct && (
            <div className="space-y-4">
              <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                {selectedProduct.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={selectedProduct.image} alt={selectedProduct.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-4xl">📦</span>
                )}
              </div>
              <h3 className="text-xl font-semibold">{selectedProduct.name}</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">{t('farmer')}:</span> {selectedProduct.farmer}
                </div>
                <div>
                  <span className="text-muted-foreground">{t('categoryLabel')}:</span> {selectedProduct.category}
                </div>
                <div>
                  <span className="text-muted-foreground">{t('price')}:</span> {formatCurrency(selectedProduct.price)}
                </div>
                <div>
                  <span className="text-muted-foreground">{t('status')}:</span>{' '}
                  <Badge variant={statusBadgeVariant(selectedProduct.status)}>{selectedProduct.status}</Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('listed')}:</span> {formatDate(selectedProduct.date)}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
