'use client'

import { useState, useMemo } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Search, Flag, CheckCircle, Eye } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { seedProducts, seedFarmer } from '@/stores/app-data-store'
import Image from 'next/image'

// Admin product list mirrors the real seed products so the admin panel
// reviews the same AP/Telugu crop data that buyers and farmers see.
export default function AdminProductsPage() {
  const t = useI18nStore((s) => s.t)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null)

  const products = useMemo(() => {
    // Derive a plain admin view from the real seed products.
    return (Array.isArray(seedProducts) ? seedProducts : []).map((p) => ({
      id: p.id,
      name: p.name,
      farmer: p.farmer?.name ?? seedFarmer.name,
      price: p.price,
      category: p.category,
      status: 'approved' as const,
      flagReason: null as string | null,
      date: p.createdAt,
      image: p.images[0] ?? null,
    }))
  }, [seedProducts, seedFarmer])

  const filteredProducts = useMemo(() => {
    return (Array.isArray(products) ? products : []).filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.farmer.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [products, searchQuery, statusFilter])

  const selectedProduct = useMemo(
    () => (Array.isArray(products) ? products : []).find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId],
  )

  const statusBadgeVariant = (status: string): 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' => {
    if (status === 'approved') return 'success'
    if (status === 'flagged') return 'destructive'
    return 'warning'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{t('productManagement')}</h1>
        <p className="text-muted-foreground">{t('reviewAndModerateProducts')}</p>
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

      <div className="space-y-4">
        {(Array.isArray(filteredProducts) ? filteredProducts : []).map((product) => (
          <Card key={product.id} className={(product.status as string) === 'flagged' ? 'border-red-200 bg-red-50' : ''}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                    {product.image ? (
                      <Image src={product.image} alt={product.name} width={48} height={48} className="object-cover" />
                    ) : (
                      <span className="text-xl">📦</span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold">{product.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      by {product.farmer} | {product.category}
                    </p>
                    {product.flagReason && (
                      <p className="text-sm text-red-600">Reason: {product.flagReason}</p>
                    )}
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
      </div>

      <Dialog open={!!selectedProductId} onOpenChange={() => setSelectedProductId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('productDetails')}</DialogTitle>
          </DialogHeader>
          {selectedProduct && (
            <div className="space-y-4">
              <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                {selectedProduct.image ? (
                  <Image src={selectedProduct.image} alt={selectedProduct.name} width={200} height={192} className="object-cover" />
                ) : (
                  <span className="text-4xl">📦</span>
                )}
              </div>
              <h3 className="text-xl font-semibold">{selectedProduct.name}</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">{t('farmer')}:</span>{' '}
                  {selectedProduct.farmer}
                </div>
                <div>
                  <span className="text-muted-foreground">{t('categoryLabel')}:</span>{' '}
                  {selectedProduct.category}
                </div>
                <div>
                  <span className="text-muted-foreground">{t('price')}:</span>{' '}
                  {formatCurrency(selectedProduct.price)}
                </div>
                <div>
                  <span className="text-muted-foreground">{t('status')}:</span>{' '}
                  <Badge variant={statusBadgeVariant(selectedProduct.status)}>{selectedProduct.status}</Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('listed')}:</span>{' '}
                  {formatDate(selectedProduct.date)}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}