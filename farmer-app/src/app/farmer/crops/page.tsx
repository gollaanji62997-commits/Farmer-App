'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Plus, Search, RefreshCw, MapPin, Loader2 } from 'lucide-react'
import { useI18nStore } from '@/stores/i18n-store'
import { useAuthStore } from '@/stores/auth-store'
import { fetchCrops, createCrop } from '@/lib/crops'
import { notify } from '@/lib/notify'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Crop } from '@/types'

const emptyForm = {
  farmer_name: '',
  crop_name: '',
  price_per_kg: '',
  quantity_kg: '',
  location: '',
}

export default function FarmerCropsPage() {
  const { lang } = useI18nStore()
  const user = useAuthStore((s) => s.user)
  const [crops, setCrops] = useState<Crop[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const loadCrops = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchCrops()
      setCrops(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load crops')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCrops()
  }, [loadCrops])

  const filteredCrops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return crops
    return crops.filter(
      (c) =>
        c.crop_name.toLowerCase().includes(q) ||
        c.farmer_name.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q),
    )
  }, [crops, searchQuery])

  const openAdd = () => {
    setForm({ ...emptyForm, farmer_name: user?.name ?? '' })
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    const farmerName = form.farmer_name.trim()
    const cropName = form.crop_name.trim()
    const location = form.location.trim()
    const price = parseFloat(form.price_per_kg)
    const quantity = parseFloat(form.quantity_kg)

    if (
      !farmerName ||
      !cropName ||
      !location ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      notify(
        lang === 'te' ? 'వివరాలు అసంపూర్ణం' : 'Incomplete details',
        lang === 'te'
          ? 'రైతు పేరు, పంట పేరు, ధర, పరిమాణం మరియు ప్రాంతం నింపండి.'
          : 'Fill farmer name, crop name, price, quantity and location.',
        'warning',
      )
      return
    }

    setSaving(true)
    try {
      const created = await createCrop({
        farmer_name: farmerName,
        crop_name: cropName,
        price_per_kg: price,
        quantity_kg: quantity,
        location,
      })
      setCrops((prev) => [created, ...prev])
      notify(
        lang === 'te' ? 'పంట జోడించబడింది' : 'Crop added',
        lang === 'te' ? `${cropName} జాబితాలో చేర్చబడింది.` : `${cropName} is now listed.`,
        'success',
      )
      setDialogOpen(false)
      setForm(emptyForm)
    } catch (err) {
      notify(
        lang === 'te' ? 'సేవ్ విఫలమైంది' : 'Could not save',
        err instanceof Error ? err.message : 'Could not save the crop',
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold">
            {lang === 'te' ? 'పంట జాబితాలు' : 'Crop Listings'}
          </h1>
          <p className="text-muted-foreground">
            {lang === 'te'
              ? 'మీ పంటలను చూడండి మరియు కొత్త పంటను జోడించండి.'
              : 'View your crops and add a new crop.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={loadCrops} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            {lang === 'te' ? 'రిఫ్రెష్' : 'Refresh'}
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openAdd}>
                <Plus className="h-4 w-4 mr-2" />
                {lang === 'te' ? 'పంటను చేర్చండి' : 'Add Crop'}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {lang === 'te' ? 'కొత్త పంటను చేర్చండి' : 'Add a new crop'}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{lang === 'te' ? 'రైతు పేరు' : 'Farmer name'}</Label>
                  <Input
                    value={form.farmer_name}
                    onChange={(e) => setForm({ ...form, farmer_name: e.target.value })}
                    placeholder="Ramesh Kumar"
                  />
                </div>
                <div className="space-y-2">
                  <Label>{lang === 'te' ? 'పంట పేరు' : 'Crop name'}</Label>
                  <Input
                    value={form.crop_name}
                    onChange={(e) => setForm({ ...form, crop_name: e.target.value })}
                    placeholder="Tomato"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{lang === 'te' ? 'ధర (₹ / కిలో)' : 'Price (₹ / kg)'}</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price_per_kg}
                      onChange={(e) => setForm({ ...form, price_per_kg: e.target.value })}
                      placeholder="32"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{lang === 'te' ? 'పరిమాణం (కిలోలు)' : 'Quantity (kg)'}</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.quantity_kg}
                      onChange={(e) => setForm({ ...form, quantity_kg: e.target.value })}
                      placeholder="60"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{lang === 'te' ? 'ప్రాంతం' : 'Location'}</Label>
                  <Input
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder={lang === 'te' ? 'కృష్ణా జిల్లా' : 'Krishna District'}
                  />
                </div>
                <Button onClick={handleSubmit} className="w-full" disabled={saving}>
                  {saving
                    ? lang === 'te'
                      ? 'సేవ్ చేస్తున్నాం...'
                      : 'Saving...'
                    : lang === 'te'
                    ? 'పంటను సేవ్ చేయండి'
                    : 'Save crop'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder={lang === 'te' ? 'పంటలను శోధించండి...' : 'Search crops...'}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>{lang === 'te' ? 'లోడ్ అవుతోంది...' : 'Loading crops...'}</span>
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

      {!loading && !error && filteredCrops.length === 0 && (
        <p className="text-center text-muted-foreground py-12">
          {lang === 'te' ? 'పంటలు ఏమీ లేవు.' : 'No crops found.'}
        </p>
      )}

      {!loading && !error && filteredCrops.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredCrops.map((crop) => (
            <Card key={String(crop.id)}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-lg">{crop.crop_name}</h3>
                    <p className="text-sm text-muted-foreground">{crop.farmer_name}</p>
                  </div>
                  <Badge variant="secondary">
                    {Number(crop.quantity_kg)} kg
                  </Badge>
                </div>
                <p className="text-xl font-bold text-farmer-600">
                  {formatCurrency(Number(crop.price_per_kg))}
                  <span className="text-sm font-normal text-muted-foreground"> / kg</span>
                </p>
                <div className="flex items-center justify-between text-xs text-muted-foreground gap-2">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {crop.location}
                  </span>
                  {crop.created_at && <span>{formatDate(new Date(crop.created_at))}</span>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
