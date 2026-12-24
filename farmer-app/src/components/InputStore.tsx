'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { ShoppingBag, Plus, X, ExternalLink, Loader2 } from 'lucide-react'

type Lang = 'te' | 'en'

type InputItem = {
  id: string
  name: string
  category: string
  brand: string | null
  price: number
  unit: string
  seller_contact: string | null
  created_at: string
  approval_status?: string
}

const CATEGORIES = ['Seeds', 'Fertilizer', 'Pesticide', 'Equipment'] as const
type Category = (typeof CATEGORIES)[number]

const CATEGORY_LABELS: Record<Category, { te: string; en: string }> = {
  Seeds: { te: 'విత్తనాలు', en: 'Seeds' },
  Fertilizer: { te: 'ఎరువులు', en: 'Fertilizer' },
  Pesticide: { te: 'పురుగుమందు', en: 'Pesticide' },
  Equipment: { te: 'పరికరాలు', en: 'Equipment' },
}

export default function InputStore() {
  const [lang, setLang] = useState<Lang>('te')
  const [items, setItems] = useState<InputItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAdd, setShowAdd] = useState(false)

  // form state
  const [name, setName] = useState('')
  const [category, setCategory] = useState<Category>('Seeds')
  const [brand, setBrand] = useState('')
  const [price, setPrice] = useState('')
  const [unit, setUnit] = useState('')
  const [sellerContact, setSellerContact] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  const fetchItems = async () => {
    if (!isSupabaseConfigured) {
      setError(t('Supabase కాన్ఫిగర్ చేయబడలేదు.', 'Supabase is not configured.'))
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('inputs_catalog')
      .select('*')
      .order('created_at', { ascending: false })
    if (err) {
      setError(err.message)
      setItems([])
    } else {
      const rows = (data as InputItem[]) || []
      setItems(rows.filter((r) => r.approval_status === 'approved' || r.approval_status == null))
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchItems()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const resetForm = () => {
    setName('')
    setCategory('Seeds')
    setBrand('')
    setPrice('')
    setUnit('')
    setSellerContact('')
    setFormError(null)
  }

  const handleAdd = async () => {
    setFormError(null)
    if (!name.trim()) {
      setFormError(t('పేరు తప్పనిసరి.', 'Name is required.'))
      return
    }
    if (!unit.trim()) {
      setFormError(t('యూనిట్ తప్పనిసరి.', 'Unit is required.'))
      return
    }
    const p = Number(price)
    if (!Number.isFinite(p) || p < 0) {
      setFormError(t('ధర సరైన సంఖ్య కావాలి.', 'Price must be a valid number.'))
      return
    }
    setSaving(true)
    const { error: err } = await supabase.from('inputs_catalog').insert([
      {
        name: name.trim(),
        category,
        brand: brand.trim() || null,
        price: p,
        unit: unit.trim(),
        seller_contact: sellerContact.trim() || null,
      },
    ])
    setSaving(false)
    if (err) {
      setFormError(err.message)
      return
    }
    resetForm()
    setShowAdd(false)
    fetchItems()
  }

  return (
    <Card className="rounded-2xl border border-gray-100 shadow-sm bg-white overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-orange-400 to-orange-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-orange-100 border border-orange-200">
              <ShoppingBag className="h-4 w-4 text-orange-700" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900">
                {t('ఇన్‌పుట్ స్టోర్', 'Input Store')}
              </CardTitle>
              <p className="text-xs text-gray-500">
                {t('విత్తనాలు & ఎరువులు', 'Seeds & Fertilizers')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setShowAdd((v) => !v)}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              <Plus className="h-4 w-4 mr-1" />
              {t('Add Item', 'Add Item')}
            </Button>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
              className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
            >
              {lang === 'te' ? 'EN' : 'TE'}
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg border border-red-200 p-2">{error}</p>}

        {showAdd && (
          <div className="rounded-xl border border-orange-100 bg-orange-50/40 p-3 space-y-2">
            <p className="text-sm font-bold text-gray-900">
              {t('కొత్త ఐటెం జోడించు', 'Add New Item')}
            </p>
            {formError && <p className="text-xs text-red-600">{formError}</p>}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('పేరు / Name', 'Name')}
              className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="h-10 rounded-xl border border-gray-200 px-2 text-sm text-gray-900"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c][lang]}
                  </option>
                ))}
              </select>
              <input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder={t('బ్రాండ్ / Brand', 'Brand')}
                className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={t('ధర ₹ / Price ₹', 'Price ₹')}
                type="number"
                className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900"
              />
              <input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder={t('యూనిట్ / Unit', 'Unit')}
                className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900"
              />
            </div>
            <input
              value={sellerContact}
              onChange={(e) => setSellerContact(e.target.value)}
              placeholder={t('సెల్లర్ సంప్రదింపు/WhatsApp', 'Seller contact/WhatsApp')}
              className="w-full h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900"
            />
            <div className="flex gap-2">
              <Button
                type="button"
                onClick={handleAdd}
                disabled={saving}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
              >
                {saving ? t('సేవ్ చేస్తోంది...', 'Saving...') : t('సేవ్', 'Save')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  resetForm()
                  setShowAdd(false)
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-6 text-gray-400 text-sm">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            {t('లోడ్ అవుతోంది...', 'Loading...')}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-6 text-gray-500 text-sm space-y-1">
            <ShoppingBag className="h-5 w-5 mx-auto mb-2 text-gray-300" />
            <p>ప్రస్తుతం స్టోర్‌లో విత్తనాలు/ఎరువులు జోడించబడలేదు.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-gray-100 bg-gray-50/40 p-4 space-y-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900">{item.name}</p>
                    <p className="text-xs text-gray-500">
                      {item.brand ? `${item.brand} • ` : ''}
                      {CATEGORY_LABELS[item.category as Category]?.[lang] ?? item.category}
                    </p>
                  </div>
                  <Badge variant="outline" className="border-orange-200 text-orange-700 bg-orange-50/50 shrink-0">
                    ₹{item.price} / {item.unit}
                  </Badge>
                </div>
                {item.seller_contact && (
                  <p className="text-xs text-gray-600">
                    {t('సెల్లర్', 'Seller')}: {item.seller_contact}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="rounded-xl border border-gray-100 bg-gray-50/40 p-3 space-y-2">
          <p className="text-xs font-bold text-gray-700">
            {t('అధికారిక సూచనలు', 'Official references')}
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="https://apagrisnet.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 hover:text-orange-800"
            >
              apagrisnet.gov.in <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://www.iffco.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 hover:text-orange-800"
            >
              iffco.in <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
