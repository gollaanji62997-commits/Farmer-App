'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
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
import { Plus, Search, RefreshCw, MapPin, Loader2, Edit, Trash2, Upload, Sprout, X, Mic, MicOff } from 'lucide-react'
import { useI18nStore } from '@/stores/i18n-store'
import { useAuthStore } from '@/stores/auth-store'
import { fetchCrops, createCrop, updateCrop, deleteCrop, uploadCropImage } from '@/lib/crops'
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
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [voiceListening, setVoiceListening] = useState(false)
  const [voiceParsing, setVoiceParsing] = useState(false)
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null)
  const recognitionRef = useRef<any>(null)
  const [editingCrop, setEditingCrop] = useState<Crop | null>(null)
  const [editForm, setEditForm] = useState({ name: '', price: '', quantity: '', category: '' })
  const [editImageFile, setEditImageFile] = useState<File | null>(null)
  const [editImagePreview, setEditImagePreview] = useState<string | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Crop | null>(null)
  const [deleting, setDeleting] = useState(false)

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

  const visibleCrops = useMemo(() => {
    return crops.filter((c) => !c.farmer_id || c.farmer_id === user?.id)
  }, [crops, user?.id])

  const filteredCrops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return visibleCrops
    return visibleCrops.filter(
      (c) =>
        c.crop_name.toLowerCase().includes(q) ||
        c.farmer_name.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q),
    )
  }, [visibleCrops, searchQuery])

  const openAdd = () => {
    setForm({ ...emptyForm, farmer_name: user?.name ?? '' })
    setImageFile(null)
    setImagePreview(null)
    setVoiceListening(false)
    setVoiceParsing(false)
    setVoiceMessage(null)
    setDialogOpen(true)
  }

  const voiceLocale = lang === 'hi' ? 'hi-IN' : lang === 'te' ? 'te-IN' : 'en-IN'

  const parseVoiceListing = useCallback(async (transcript: string) => {
    setVoiceParsing(true)
    setVoiceMessage(null)
    try {
      const res = await fetch('/api/parse-crop-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: transcript, language: lang }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) {
        setVoiceMessage(data?.message || (lang === 'te' ? 'పార్స్ విఫలమైంది' : 'Could not parse details'))
        return
      }
      const parsed = data.data || {}
      const quantity = Number(parsed.quantity) || 0
      const unit = parsed.unit || 'kg'
      let qtyKg = quantity
      if (unit === 'quintal') qtyKg = quantity * 100
      else if (unit === 'bags') qtyKg = quantity * 50
      else if (unit === 'tons') qtyKg = quantity * 1000
      setForm((prev) => ({
        ...prev,
        crop_name: parsed.cropName ? String(parsed.cropName) : prev.crop_name,
        price_per_kg: parsed.expectedPricePerKg ? String(parsed.expectedPricePerKg) : prev.price_per_kg,
        quantity_kg: qtyKg ? String(qtyKg) : prev.quantity_kg,
      }))
      const parts = []
      if (parsed.cropName) parts.push(parsed.cropName)
      if (quantity) parts.push(`${quantity} ${unit}`)
      if (parsed.expectedPricePerKg) parts.push(`₹${parsed.expectedPricePerKg}/kg`)
      if (parsed.harvestDate) parts.push(`harvest: ${parsed.harvestDate}`)
      setVoiceMessage(
        (lang === 'te' ? 'నింపబడింది: ' : 'Filled: ') + (parts.join(', ') || (lang === 'te' ? 'వివరాలు' : 'details')),
      )
    } catch (err) {
      setVoiceMessage(err instanceof Error ? err.message : (lang === 'te' ? 'పార్స్ విఫలమైంది' : 'Could not parse details'))
    } finally {
      setVoiceParsing(false)
    }
  }, [lang])

  const startVoiceListing = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      setVoiceMessage(lang === 'te' ? 'వాయిస్ మద్దతు లేదు' : 'Voice input not supported')
      return
    }
    try {
      const recognition = new SR()
      recognition.lang = voiceLocale
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      recognition.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || ''
        if (transcript) parseVoiceListing(transcript)
      }
      recognition.onerror = () => {
        setVoiceListening(false)
        setVoiceMessage(lang === 'te' ? 'వాయిస్ విఫలమైంది' : 'Voice input failed')
      }
      recognition.onend = () => setVoiceListening(false)
      recognitionRef.current = recognition
      recognition.start()
      setVoiceListening(true)
    } catch {
      setVoiceListening(false)
      setVoiceMessage(lang === 'te' ? 'వాయిస్ ప్రారంభించలేకపోయింది' : 'Could not start voice input')
    }
  }, [voiceLocale, lang, parseVoiceListing])

  const stopVoiceListing = useCallback(() => {
    try {
      recognitionRef.current?.stop()
    } catch {
      // no-op
    }
    setVoiceListening(false)
  }, [])

  const selectImage = (file: File | null, mode: 'add' | 'edit') => {
    if (!file) {
      if (mode === 'add') {
        setImageFile(null)
        setImagePreview(null)
      } else {
        setEditImageFile(null)
        setEditImagePreview(editingCrop?.image_url ?? null)
      }
      return
    }
    if (!file.type.startsWith('image/')) {
      notify(
        lang === 'te' ? 'చిత్రం మాత్రమే' : 'Image only',
        lang === 'te' ? 'దయచేసి ఒక చిత్రం ఫైల్ ఎంచుకోండి.' : 'Please choose an image file.',
        'warning',
      )
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      notify(
        lang === 'te' ? 'ఫైల్ చాలా పెద్దది' : 'File too large',
        lang === 'te' ? 'చిత్రం 10 MB కంటే చిన్నదిగా ఉండాలి.' : 'The image must be smaller than 10 MB.',
        'warning',
      )
      return
    }
    const preview = URL.createObjectURL(file)
    if (mode === 'add') {
      setImageFile(file)
      setImagePreview(preview)
    } else {
      setEditImageFile(file)
      setEditImagePreview(preview)
    }
  }

  const clearAddImage = () => {
    setImageFile(null)
    setImagePreview(null)
  }

  const clearEditImage = () => {
    setEditImageFile(null)
    setEditImagePreview(null)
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
      const imageUrl = imageFile ? await uploadCropImage(imageFile) : undefined
      const created = await createCrop({
        farmer_id: user?.id ?? null,
        farmer_name: farmerName,
        crop_name: cropName,
        price_per_kg: price,
        quantity_kg: quantity,
        location,
        ...(imageUrl ? { image_url: imageUrl } : {}),
      })
      setCrops((prev) => [created, ...prev])
      notify(
        lang === 'te' ? 'పంట జోడించబడింది' : 'Crop added',
        lang === 'te' ? `${cropName} జాబితాలో చేర్చబడింది.` : `${cropName} is now listed.`,
        'success',
      )
      setDialogOpen(false)
      setForm(emptyForm)
      clearAddImage()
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

  const openEdit = (crop: Crop) => {
    if (crop.farmer_id && crop.farmer_id !== user?.id) return
    setEditingCrop(crop)
    setEditForm({
      name: crop.crop_name,
      price: String(crop.price_per_kg),
      quantity: String(crop.quantity_kg),
      category: crop.category ?? '',
    })
    setEditImageFile(null)
    setEditImagePreview(crop.image_url ?? null)
  }

  const handleEditSubmit = async () => {
    if (!editingCrop) return
    if (editingCrop.farmer_id && editingCrop.farmer_id !== user?.id) return
    const name = editForm.name.trim()
    const price = parseFloat(editForm.price)
    const quantity = parseFloat(editForm.quantity)
    const category = editForm.category.trim()

    if (!name || !Number.isFinite(price) || price <= 0 || !Number.isFinite(quantity) || quantity <= 0) {
      notify(
        lang === 'te' ? 'వివరాలు అసంపూర్ణం' : 'Incomplete details',
        lang === 'te'
          ? 'పంట పేరు, ధర మరియు పరిమాణం సరిగ్గా నింపండి.'
          : 'Fill a valid crop name, price and quantity.',
        'warning',
      )
      return
    }

    setSavingEdit(true)
    try {
      const uploadedUrl = editImageFile ? await uploadCropImage(editImageFile) : undefined
      const imageUrl = uploadedUrl ?? editingCrop.image_url ?? undefined
      const updated = await updateCrop(editingCrop.id, {
        name,
        price,
        quantity,
        category,
        ...(imageUrl !== undefined ? { image_url: imageUrl } : {}),
      })
      setCrops((prev) => prev.map((c) => (String(c.id) === String(editingCrop.id) ? updated : c)))
      notify(
        lang === 'te' ? 'పంట నవీకరించబడింది' : 'Crop updated',
        lang === 'te' ? `${name} నవీకరించబడింది.` : `${name} was updated.`,
        'success',
      )
      setEditingCrop(null)
      setEditImageFile(null)
      setEditImagePreview(null)
    } catch (err) {
      notify(
        lang === 'te' ? 'నవీకరణ విఫలమైంది' : 'Could not update',
        err instanceof Error ? err.message : 'Could not update the crop',
        'error',
      )
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    if (deleteTarget.farmer_id && deleteTarget.farmer_id !== user?.id) return
    setDeleting(true)
    try {
      await deleteCrop(deleteTarget.id)
      setCrops((prev) => prev.filter((c) => String(c.id) !== String(deleteTarget.id)))
      notify(
        lang === 'te' ? 'పంట తొలగించబడింది' : 'Crop deleted',
        lang === 'te' ? `${deleteTarget.crop_name} తొలగించబడింది.` : `${deleteTarget.crop_name} was deleted.`,
        'success',
      )
      setDeleteTarget(null)
    } catch (err) {
      notify(
        lang === 'te' ? 'తొలగింపు విఫలమైంది' : 'Could not delete',
        err instanceof Error ? err.message : 'Could not delete the crop',
        'error',
      )
    } finally {
      setDeleting(false)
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
                  <Button
                    type="button"
                    onClick={voiceListening ? stopVoiceListing : startVoiceListing}
                    className="w-full bg-gradient-to-r from-rose-500 to-orange-500 text-white hover:from-rose-600 hover:to-orange-600"
                    disabled={voiceParsing}
                  >
                    {voiceListening ? <MicOff className="h-4 w-4 mr-2" /> : <Mic className="h-4 w-4 mr-2" />}
                    {voiceListening
                      ? lang === 'te'
                        ? 'వినడం ఆపండి'
                        : 'Stop listening'
                      : lang === 'te'
                      ? 'మాట్లాడి పంట వివరాలు చెప్పండి'
                      : 'Speak Crop Details'}
                  </Button>
                  {voiceParsing && (
                    <p className="text-xs text-gray-500 flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {lang === 'te' ? 'వివరాలు పార్స్ చేస్తున్నాం...' : 'Parsing details...'}
                    </p>
                  )}
                  {voiceMessage && (
                    <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-xs text-emerald-700">{voiceMessage}</p>
                  )}
                </div>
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
                <div className="space-y-2">
                  <Label>{lang === 'te' ? 'పంట చిత్రం' : 'Crop image'}</Label>
                  {imagePreview ? (
                    <div className="relative rounded-lg overflow-hidden border bg-gray-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imagePreview} alt="Crop preview" className="h-40 w-full object-cover" />
                      <button
                        type="button"
                        onClick={clearAddImage}
                        className="absolute top-2 right-2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                        aria-label={lang === 'te' ? 'చిత్రం తొలగించండి' : 'Remove image'}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex h-32 w-full items-center justify-center rounded-lg border border-dashed bg-gray-50 text-gray-400">
                      <Sprout className="h-8 w-8" />
                    </div>
                  )}
                  <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    <Upload className="h-4 w-4" />
                    {lang === 'te' ? 'చిత్రం ఎంచుకోండి' : 'Choose image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => selectImage(e.target.files?.[0] ?? null, 'add')}
                    />
                  </label>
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
            <Card key={String(crop.id)} className="overflow-hidden">
              {crop.image_url ? (
                <div className="h-40 w-full bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={crop.image_url} alt={crop.crop_name} className="h-full w-full object-cover" />
                </div>
              ) : (
                <div className="flex h-40 w-full items-center justify-center bg-gray-100 text-gray-400">
                  <Sprout className="h-10 w-10" />
                </div>
              )}
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-lg">{crop.crop_name}</h3>
                    <p className="text-sm text-muted-foreground">{crop.farmer_name}</p>
                    {crop.category && (
                      <Badge variant="outline" className="mt-1">
                        {crop.category}
                      </Badge>
                    )}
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
                <div className="flex gap-2 pt-2 border-t">
                  {(!crop.farmer_id || crop.farmer_id === user?.id) && (
                    <>
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(crop)}>
                        <Edit className="h-3.5 w-3.5 mr-1" />
                        {lang === 'te' ? 'సవరించండి' : 'Edit'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                        onClick={() => setDeleteTarget(crop)}
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        {lang === 'te' ? 'తొలగించండి' : 'Delete'}
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit crop dialog */}
      <Dialog open={!!editingCrop} onOpenChange={(open) => !open && !savingEdit && setEditingCrop(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {lang === 'te' ? 'పంటను సవరించండి' : 'Edit crop'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{lang === 'te' ? 'పంట పేరు' : 'Crop name'}</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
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
                  value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                  placeholder="32"
                />
              </div>
              <div className="space-y-2">
                <Label>{lang === 'te' ? 'పరిమాణం (కిలోలు)' : 'Quantity (kg)'}</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.quantity}
                  onChange={(e) => setEditForm({ ...editForm, quantity: e.target.value })}
                  placeholder="60"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{lang === 'te' ? 'వర్గం' : 'Category'}</Label>
              <Input
                value={editForm.category}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                placeholder={lang === 'te' ? 'కూరగాయలు' : 'Vegetables'}
              />
            </div>
            <div className="space-y-2">
              <Label>{lang === 'te' ? 'పంట చిత్రం' : 'Crop image'}</Label>
              {editImagePreview ? (
                <div className="relative rounded-lg overflow-hidden border bg-gray-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={editImagePreview} alt="Crop preview" className="h-40 w-full object-cover" />
                  <button
                    type="button"
                    onClick={clearEditImage}
                    className="absolute top-2 right-2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                    aria-label={lang === 'te' ? 'చిత్రం తొలగించండి' : 'Remove image'}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex h-32 w-full items-center justify-center rounded-lg border border-dashed bg-gray-50 text-gray-400">
                  <Sprout className="h-8 w-8" />
                </div>
              )}
              <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                <Upload className="h-4 w-4" />
                {lang === 'te' ? 'చిత్రం ఎంచుకోండి' : 'Choose image'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => selectImage(e.target.files?.[0] ?? null, 'edit')}
                />
              </label>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setEditingCrop(null)
                  setEditImageFile(null)
                  setEditImagePreview(null)
                }}
                disabled={savingEdit}
              >
                {lang === 'te' ? 'రద్దు చేయండి' : 'Cancel'}
              </Button>
              <Button className="flex-1" onClick={handleEditSubmit} disabled={savingEdit}>
                {savingEdit
                  ? lang === 'te'
                    ? 'సేవ్ చేస్తున్నాం...'
                    : 'Saving...'
                  : lang === 'te'
                  ? 'నవీకరించండి'
                  : 'Update crop'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && !deleting && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {lang === 'te' ? 'పంటను తొలగించాలా?' : 'Delete this crop?'}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {lang === 'te'
              ? `${deleteTarget?.crop_name ?? ''} శాశ్వతంగా తొలగించబడుతుంది. ఇది తిరిగి రాదు.`
              : `${deleteTarget?.crop_name ?? ''} will be deleted permanently. This cannot be undone.`}
          </p>
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              {lang === 'te' ? 'రద్దు చేయండి' : 'Cancel'}
            </Button>
            <Button
              className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting
                ? lang === 'te'
                  ? 'తొలగిస్తున్నాం...'
                  : 'Deleting...'
                : lang === 'te'
                ? 'తొలగించండి'
                : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
