'use client'

import { useState, useTransition, useCallback, useEffect, useRef, useMemo } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { useTeluguSpeech } from '@/hooks/useTeluguSpeech'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, Edit, Trash2, Search, Volume2, Mic, MicOff, TrendingUp, TrendingDown, Minus, QrCode } from 'lucide-react'
import ProductTraceabilityQR from '@/components/modules/ProductTraceabilityQR'
import { formatCurrency } from '@/lib/utils'
import { Product, ProductCategory } from '@/types'
import type { Crop } from '@/types'
import { useAuthStore } from '@/stores/auth-store'
import { fetchCrops, createCrop, updateCrop, deleteCrop, uploadCropImage } from '@/lib/crops'
import { notify } from '@/lib/notify'
import Image from 'next/image'

interface ProductForm {
  name: string
  description: string
  category: ProductCategory
  price: string
  quantityStock: string
  unit: string
  imageFile: File | null
  imagePreview: string | null
}

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  isFinal: boolean
  0: SpeechRecognitionAlternativeLike
  length: number
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: {
    length: number
    [index: number]: SpeechRecognitionResultLike
  }
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

const emptyForm: ProductForm = {
  name: '',
  description: '',
  category: 'VEGETABLES',
  price: '',
  quantityStock: '',
  unit: 'కిలోగ్రాము',
  imageFile: null,
  imagePreview: null,
}

const MANDI_REFERENCE: { keywords: string[]; label: string; price: number }[] = [
  { keywords: ['tomato', 'టమాటా', 'టమేటా', 'టమోటా'], label: 'Tomato', price: 28 },
  { keywords: ['onion', 'ఉల్లి', 'ఉల్లిపాయ'], label: 'Onion', price: 30 },
  { keywords: ['potato', 'బంగాళ', 'ఆలుగడ్డ'], label: 'Potato', price: 25 },
  { keywords: ['spinach', 'పాలకూర'], label: 'Spinach', price: 22 },
  { keywords: ['milk', 'పాలు'], label: 'Milk (per litre)', price: 65 },
  { keywords: ['egg', 'గుడ్లు', 'గుడ్డు'], label: 'Eggs (per piece)', price: 7 },
  { keywords: ['honey', 'తేనె'], label: 'Honey (per 500g)', price: 260 },
  { keywords: ['rice', 'బియ్యం'], label: 'Rice', price: 45 },
  { keywords: ['brinjal', 'వంకాయ'], label: 'Brinjal', price: 32 },
  { keywords: ['okra', 'bhendi', 'బెండకాయ'], label: 'Okra', price: 35 },
  { keywords: ['mango', 'మామిడి', 'మామిడికాయ'], label: 'Mango', price: 90 },
  { keywords: ['banana', 'అరటి'], label: 'Banana', price: 50 },
  { keywords: ['chilli', 'మిర్చి', 'మిరప'], label: 'Green Chilli', price: 40 },
  { keywords: ['custard', 'సీతాఫలం'], label: 'Custard Apple', price: 140 },
]

function findMandiReference(name: string) {
  const lower = name.toLowerCase()
  if (!lower.trim()) return null
  return MANDI_REFERENCE.find((r) => r.keywords.some((k) => lower.includes(k.toLowerCase()))) ?? null
}

function getMarketHint(name: string, priceStr: string) {
  const ref = findMandiReference(name)
  const price = parseFloat(priceStr)
  if (!ref) return null
  if (!Number.isFinite(price) || price <= 0) {
    return { ref, level: 'none' as const, label: 'Enter price to compare' }
  }
  const ratio = price / ref.price
  if (ratio <= 0.85) {
    return {
      ref,
      level: 'low' as const,
      label: `Low — ${Math.round((1 - ratio) * 100)}% below mandi ref`,
    }
  }
  if (ratio >= 1.15) {
    return {
      ref,
      level: 'high' as const,
      label: `High — ${Math.round((ratio - 1) * 100)}% above mandi ref`,
    }
  }
  return { ref, level: 'fair' as const, label: 'Competitive — close to mandi ref' }
}

function parseSpokenProduct(raw: string): Partial<ProductForm> {
  const transcript = raw.trim()
  if (!transcript) return {}
  let working = transcript.replace(/[₹]/g, ' ')

  const numbers = (working.match(/\d+(?:\.\d+)?/g) ?? []).map((n) => parseFloat(n))
  const quantity = numbers.length > 0 && Number.isFinite(numbers[0]) ? Math.max(1, Math.round(numbers[0])) : undefined
  const price = numbers.length > 1 && Number.isFinite(numbers[1]) ? numbers[1] : undefined

  let unit = 'కిలోగ్రాము'
  const lower = working.toLowerCase()
  if (/(kg|kgs|kilo|kilogram|కిలో|కిలోలు|కిలోగ్రాము)/i.test(lower)) unit = 'కిలోగ్రాము'
  else if (/(litre|liter|లీటర్|లీటర్లు)/i.test(lower)) unit = 'లీటర్'
  else if (/(packet|pack|ప్యాకెట్|ప్యాక్)/i.test(lower)) unit = 'ప్యాక్ (10)'
  else if (/(jar|జార్)/i.test(lower)) unit = 'జార్ (500 గ్రాములు)'
  else if (/(box|బాక్స్)/i.test(lower)) unit = 'బాక్స్'

  // Remove numbers, unit words and command words to leave the product name.
  const stripWords = [
    'kg', 'kgs', 'kilo', 'kilograms', 'kilogram', 'litre', 'liter', 'litres', 'liters',
    'packet', 'pack', 'jar', 'box', 'price', 'rupees', 'rupee', 'rs', 'for', 'per', 'of',
    'add', 'product', 'new', 'create', 'at', 'and',
    'కిలోగ్రాము', 'కిలోగ్రాములు', 'కిలోలు', 'కిలో', 'లీటర్', 'లీటర్లు', 'ప్యాకెట్', 'ప్యాక్',
    'జార్', 'బాక్స్', 'ధర', 'రూపాయలు', 'రూపాయి', 'చేర్చండి', 'యాడ్', 'కొత్త', 'ఉత్పత్తి',
  ]
  let name = working
  name = name.replace(/\d+(?:\.\d+)?/g, ' ')
  stripWords.forEach((word) => {
    if (/^[a-z]+$/i.test(word)) {
      name = name.replace(new RegExp(`\\b${word}\\b`, 'gi'), ' ')
    } else {
      name = name.split(word).join(' ')
    }
  })
  name = name.replace(/[,.!?;:]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!name) name = transcript

  const categoryLower = name.toLowerCase()
  let category: ProductCategory = 'VEGETABLES'
  if (/(apple|mango|banana|fruit|పండు|పండ్లు|మామిడి|అరటి|సీతాఫలం)/i.test(categoryLower)) category = 'FRUITS'
  else if (/(milk|egg|curd|paneer|పాలు|గుడ్లు|పెరుగు)/i.test(categoryLower)) category = 'DAIRY'
  else if (/(rice|wheat|grain|బియ్యం|గోధుమ|పిండి)/i.test(categoryLower)) category = 'GRAINS'
  else if (/(honey|తేనె)/i.test(categoryLower)) category = 'HONEY'
  else if (/(spinach|herb|coriander|mint|పాలకూర|కొత్తిమీర|పుదీనా)/i.test(categoryLower)) category = 'HERBS'

  const result: Partial<ProductForm> = {
    name,
    category,
    unit,
    description: `${name} — ${transcript}`,
  }
  if (quantity !== undefined) result.quantityStock = String(quantity)
  if (price !== undefined) result.price = String(price)
  return result
}

function cropToProduct(crop: Crop, farmerName: string, farmerId: string): Product {
  const created = crop.created_at ? new Date(crop.created_at) : new Date()
  return {
    id: String(crop.id),
    name: crop.crop_name,
    description: crop.category || '',
    category: (crop.category as ProductCategory) || 'OTHER',
    price: Number(crop.price_per_kg) || 0,
    quantityStock: Number(crop.quantity_kg) || 0,
    unit: 'కిలోగ్రాము',
    images: crop.image_url ? [crop.image_url] : [],
    farmerId: crop.farmer_id || farmerId,
    farmer: {
      id: crop.farmer_id || farmerId,
      email: '',
      name: crop.farmer_name || farmerName,
      role: 'FARMER',
      address: crop.location,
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

export default function FarmerProductsPage() {
  const t = useI18nStore((s) => s.t)
  const { lang } = useI18nStore()
  const { speakTelugu } = useTeluguSpeech()
  const authUser = useAuthStore((s) => s.user)
  const [searchQuery, setSearchQuery] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [traceProduct, setTraceProduct] = useState<Product | null>(null)
  const [formData, setFormData] = useState<ProductForm>(emptyForm)
  const [localProducts, setLocalProducts] = useState<Product[]>([])
  const [isPending, startTransition] = useTransition()
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [voiceListening, setVoiceListening] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  const loadProducts = useCallback(async () => {
    if (!authUser?.id) {
      setLocalProducts([])
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError(null)
    try {
      const crops = await fetchCrops()
      const mine = crops.filter(
        (c) =>
          c.farmer_id === authUser.id ||
          String(c.farmer_name || '').trim().toLowerCase() === String(authUser.name || '').trim().toLowerCase(),
      )
      setLocalProducts(mine.map((c) => cropToProduct(c, authUser.name, authUser.id)))
    } catch (err) {
      console.error('Farmer products load error:', err)
      setLoadError(err instanceof Error ? err.message : 'Could not load products')
    } finally {
      setLoading(false)
    }
  }, [authUser?.id, authUser?.name])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  // Stop speech recognition on unmount.
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort()
      } catch {
        // ignore
      }
    }
  }, [])

  const filteredProducts = (Array.isArray(localProducts) ? localProducts : []).filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const openAdd = useCallback(() => {
    stopListening()
    setEditingProduct(null)
    setFormData(emptyForm)
    setVoiceError(null)
    setVoiceTranscript(null)
    setIsDialogOpen(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openEdit = useCallback((product: Product) => {
    stopListening()
    setEditingProduct(product)
    setFormData({
      name: product.name,
      description: product.description,
      category: product.category,
      price: product.price.toString(),
      quantityStock: product.quantityStock.toString(),
      unit: product.unit,
      imageFile: null,
      imagePreview: product.images[0] ?? null,
    })
    setVoiceError(null)
    setVoiceTranscript(null)
    setIsDialogOpen(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function stopListening() {
    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore
    }
    setVoiceListening(false)
  }

  const startVoiceAdd = useCallback(() => {
    setVoiceError(null)
    setVoiceTranscript(null)
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor
      webkitSpeechRecognition?: SpeechRecognitionConstructor
    }
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition

    // Open the add form so the farmer can review the filled values.
    setEditingProduct(null)
    setFormData(emptyForm)
    setIsDialogOpen(true)

    if (!RecognitionCtor) {
      setVoiceError(
        lang === 'te'
          ? 'ఈ బ్రౌజర్ వాయిస్ గుర్తింపును మద్దతు ఇవ్వదు. దయచేసి Chrome వాడండి లేదా ఫారంను చేతితో నింపండి.'
          : 'This browser does not support Speech Recognition. Use Chrome or fill the form manually.',
      )
      return
    }

    try {
      const recognition = new RecognitionCtor()
      recognition.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      recognition.continuous = false
      recognition.interimResults = true
      recognition.onresult = (event) => {
        let interim = ''
        let finalText = ''
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i]
          const text = result[0]?.transcript ?? ''
          if (result.isFinal) finalText += text
          else interim += text
        }
        if (interim) setVoiceTranscript(interim.trim())
        if (finalText.trim()) {
          const spoken = finalText.trim()
          setVoiceTranscript(spoken)
          const parsed = parseSpokenProduct(spoken)
          setFormData((prev) => ({
            ...prev,
            ...parsed,
            description: parsed.description || prev.description,
          }))
          setVoiceListening(false)
          try {
            recognition.stop()
          } catch {
            // ignore
          }
        }
      }
      recognition.onerror = (event) => {
        setVoiceListening(false)
        const err = event?.error || ''
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          setVoiceError(
            lang === 'te'
              ? 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో మైక్రోఫోన్ అనుమతించండి.'
              : 'Microphone permission was denied. Allow microphone access in browser settings.',
          )
        } else if (err === 'no-speech') {
          setVoiceError(
            lang === 'te'
              ? 'మాట వినపడలేదు. మళ్లీ "Voice Add" నొక్కి మాట్లాడండి.'
              : 'No speech detected. Press Voice Add again and speak.',
          )
        } else {
          setVoiceError(
            lang === 'te'
              ? 'వాయిస్ గుర్తింపు విఫలమైంది. మళ్లీ ప్రయత్నించండి లేదా ఫారంను చేతితో నింపండి.'
              : 'Voice recognition failed. Try again or fill the form manually.',
          )
        }
      }
      recognition.onend = () => {
        setVoiceListening(false)
      }
      recognitionRef.current = recognition
      recognition.start()
      setVoiceListening(true)
    } catch {
      setVoiceListening(false)
      setVoiceError(
        lang === 'te'
          ? 'వాయిస్ సేవను ప్రారంభించలేకపోయాం. ఫారంను చేతితో నింపండి.'
          : 'Could not start voice recognition. Please fill the form manually.',
      )
    }
  }, [lang])

  const removeImage = useCallback(() => {
    setFormData((f) => ({ ...f, imageFile: null, imagePreview: null }))
  }, [])

  const handleImageChange = useCallback((file: File | null) => {
    if (!file) {
      setFormData((f) => ({ ...f, imageFile: null, imagePreview: null }))
      return
    }
    if (!file.type.startsWith('image/')) return
    if (file.size > 10 * 1024 * 1024) return
    const preview = URL.createObjectURL(file)
    setFormData((f) => ({ ...f, imageFile: file, imagePreview: preview }))
  }, [])

  const marketHint = useMemo(
    () => getMarketHint(formData.name, formData.price),
    [formData.name, formData.price],
  )

  const handleSubmit = useCallback(async () => {
    const name = formData.name.trim()
    const description = formData.description.trim() || name
    const price = parseFloat(formData.price)
    const quantityStock = parseInt(formData.quantityStock, 10)
    if (!name || !description || !formData.price || !formData.quantityStock || isNaN(price) || isNaN(quantityStock)) {
      notify(
        lang === 'te' ? 'వివరాలు అసంపూర్ణం' : 'Incomplete details',
        lang === 'te' ? 'పేరు, ధర మరియు స్టాక్ నింపండి.' : 'Please fill name, price and stock.',
        'warning',
      )
      return
    }

    if (!authUser?.id) {
      notify(
        lang === 'te' ? 'లాగిన్ అవసరం' : 'Login required',
        lang === 'te' ? 'ఉత్పత్తి సేవ్ చేయడానికి లాగిన్ అవ్వండి.' : 'Please log in to save a product.',
        'warning',
      )
      return
    }

    if (!editingProduct) {
      setSaving(true)
      try {
        const imageUrl = formData.imageFile ? await uploadCropImage(formData.imageFile) : undefined
        await createCrop({
          farmer_id: authUser.id,
          farmer_name: authUser.name || 'Farmer',
          crop_name: name,
          price_per_kg: price,
          quantity_kg: quantityStock,
          location: authUser.address || 'Unknown',
          category: formData.category,
          ...(imageUrl ? { image_url: imageUrl } : {}),
        })
        await loadProducts()
        notify(
          lang === 'te' ? 'ఉత్పత్తి జోడించబడింది' : 'Product added',
          lang === 'te' ? `${name} జాబితాలో చేర్చబడింది.` : `${name} was added to your list.`,
          'success',
        )
        stopListening()
        setIsDialogOpen(false)
        setEditingProduct(null)
        setFormData(emptyForm)
        setVoiceTranscript(null)
        setVoiceError(null)
      } catch (err) {
        console.error('crops insert error:', err)
        notify(
          lang === 'te' ? 'సేవ్ విఫలమైంది' : 'Could not save',
          err instanceof Error ? err.message : 'Could not save the crop',
          'error',
        )
      } finally {
        setSaving(false)
      }
      return
    }

    setSaving(true)
    try {
      const uploadedUrl = formData.imageFile ? await uploadCropImage(formData.imageFile) : undefined
      const imageUrl = uploadedUrl ?? editingProduct.images[0] ?? undefined
      await updateCrop(editingProduct.id, {
        name,
        price,
        quantity: quantityStock,
        category: formData.category,
        ...(imageUrl !== undefined ? { image_url: imageUrl } : {}),
      })
      await loadProducts()
      notify(
        lang === 'te' ? 'ఉత్పత్తి నవీకరించబడింది' : 'Product updated',
        lang === 'te' ? `${name} సేవ్ చేయబడింది.` : `${name} was saved.`,
        'success',
      )
      stopListening()
      setIsDialogOpen(false)
      setEditingProduct(null)
      setFormData(emptyForm)
      setVoiceTranscript(null)
      setVoiceError(null)
    } catch (err) {
      console.error('crops update error:', err)
      notify(
        lang === 'te' ? 'నవీకరణ విఫలమైంది' : 'Could not update',
        err instanceof Error ? err.message : 'Could not update the crop',
        'error',
      )
    } finally {
      setSaving(false)
    }
  }, [formData, editingProduct, lang, authUser, loadProducts])

  const handleDelete = useCallback(
    async (product: Product) => {
      try {
        await deleteCrop(product.id)
        setLocalProducts((prev) => (Array.isArray(prev) ? prev : []).filter((p) => p.id !== product.id))
        notify(
          lang === 'te' ? 'ఉత్పత్తి తొలగించబడింది' : 'Product removed',
          product.name,
          'info',
        )
      } catch (err) {
        console.error('crops delete error:', err)
        notify(
          lang === 'te' ? 'తొలగింపు విఫలమైంది' : 'Could not delete',
          err instanceof Error ? err.message : 'Could not delete the crop',
          'error',
        )
      }
    },
    [lang],
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold">
            {lang === 'te' ? 'నా ఉత్పత్తులు' : t('myProducts')}
          </h1>
          <button
            type="button"
            onClick={() =>
              speakTelugu(
                lang === 'te'
                  ? 'మీ ఉత్పత్తుల జాబితాను చూడండి మరియు నిర్వహించండి.'
                  : 'View and manage your product inventory.',
              )
            }
            className="p-1 rounded hover:bg-gray-100 transition-colors"
            aria-label="వినండి"
            title="వినండి"
          >
            <Volume2 className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </button>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={startVoiceAdd}
            className={`border-green-600 text-green-700 hover:bg-green-50 ${voiceListening ? 'animate-pulse bg-green-50' : ''}`}
          >
            {voiceListening ? <MicOff className="h-4 w-4 mr-2" /> : <Mic className="h-4 w-4 mr-2" />}
            {voiceListening
              ? lang === 'te'
                ? 'వింటున్నాం... మాట్లాడండి'
                : 'Listening... speak now'
              : lang === 'te'
              ? 'మాట్లాడి యాడ్ చేయండి / Voice Add'
              : 'Voice Add (మాట్లాడి యాడ్ చేయండి)'}
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            if (!open) {
              stopListening()
              setVoiceError(null)
            }
            setIsDialogOpen(open)
          }}>
            <DialogTrigger asChild>
              <Button onClick={openAdd}>
                <Plus className="h-4 w-4 mr-2" />
                {lang === 'te' ? 'ఉత్పత్తిని చేర్చండి' : t('addProduct')}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingProduct
                    ? lang === 'te' ? 'ఉత్పత్తిని సవరించండి' : t('editProduct')
                    : lang === 'te' ? 'కొత్త ఉత్పత్తిని చేర్చండి' : t('addNewProduct')}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {(voiceListening || voiceError || voiceTranscript) && (
                  <div
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      voiceError
                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                        : 'border-green-200 bg-green-50 text-green-800'
                    }`}
                  >
                    {voiceListening && (
                      <p className="flex items-center gap-2 font-medium">
                        <Mic className="h-4 w-4 animate-pulse" />
                        {lang === 'te'
                          ? 'వింటున్నాం... ఉదా: "టమాటా 50 కిలోలు"'
                          : 'Listening... e.g. "Tomato 50 kg"'}
                      </p>
                    )}
                    {voiceError && <p>{voiceError}</p>}
                    {voiceTranscript && !voiceListening && (
                      <p className="text-xs mt-1">
                        {lang === 'te' ? 'విన్న మాట:' : 'Heard:'} <span className="font-medium">{voiceTranscript}</span>
                      </p>
                    )}
                    <p className="text-[11px] mt-1 opacity-80">
                      {lang === 'te'
                        ? 'ఫారంను చేతితో కూడా సవరించవచ్చు.'
                        : 'You can edit the filled fields manually.'}
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>{lang === 'te' ? 'ఉత్పత్తి పేరు' : t('productName')}</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={lang === 'te' ? 'తాజా టమేటాలు' : 'తాజా టమేటాలు'}
                  />
                </div>

                <div className="space-y-2">
                  <Label>{lang === 'te' ? 'వివరణ' : t('description')}</Label>
                  <Input
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder={lang === 'te' ? 'కృష్ణా జిల్లా నుండి సహజ టమేటాలు' : 'కృష్ణా జిల్లా నుండి సహజ టమేటాలు'}
                  />
                </div>

                {/* Image upload + live preview */}
                <div className="space-y-2">
                  <Label>{lang === 'te' ? 'ఫోటోను జోడించండి (ఐచ్ఛికం)' : t('attachPhotoOptional')}</Label>
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null
                          handleImageChange(file)
                        }}
                        className="file:mr-4 file:py-1.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-farmer-100 file:text-farmer-700 hover:file:bg-farmer-200"
                      />
                    </div>
                    <Button variant="outline" type="button" onClick={removeImage} className="shrink-0">
                      {lang === 'te' ? 'ఫోటోను తొలగించండి' : t('removePhoto')}
                    </Button>
                  </div>

                  {formData.imagePreview && (
                    <div className="mt-2 relative rounded-lg overflow-hidden border">
                      <Image
                        src={formData.imagePreview}
                        alt={formData.name}
                        width={120}
                        height={120}
                        className="object-cover w-24 h-24"
                      />
                      <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs text-center py-1">
                        {formData.imageFile?.name ?? ''}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{lang === 'te' ? 'వర్గం' : t('category')}</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(v) => setFormData({ ...formData, category: v as ProductCategory })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="VEGETABLES">{lang === 'te' ? 'కూరగడలు' : t('vegetableCategory')}</SelectItem>
                        <SelectItem value="FRUITS">{lang === 'te' ? 'పండ్లు' : t('fruitCategory')}</SelectItem>
                        <SelectItem value="DAIRY">{lang === 'te' ? 'పాల ఉత్పత్తులు' : t('dairyCategory')}</SelectItem>
                        <SelectItem value="GRAINS">{lang === 'te' ? 'పిండి పదార్థాలు' : t('grainsCategory')}</SelectItem>
                        <SelectItem value="HONEY">{lang === 'te' ? 'తేనె మరియు ప్రిజర్వెస్' : t('honeyCategory')}</SelectItem>
                        <SelectItem value="HERBS">{lang === 'te' ? 'తాజా మొక్కజాలం' : t('herbsCategory')}</SelectItem>
                        <SelectItem value="OTHER">{lang === 'te' ? 'ఇతర' : t('otherCategory')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>{lang === 'te' ? 'యూనిట్' : t('unit')}</Label>
                    <Select
                      value={formData.unit}
                      onValueChange={(v) => setFormData({ ...formData, unit: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="కిలోగ్రాము">కిలోగ్రాము</SelectItem>
                        <SelectItem value="ప్యాక్ (10)">ప్యాక్ (10)</SelectItem>
                        <SelectItem value="జార్ (500 గ్రాములు)">జార్ (500 గ్రాములు)</SelectItem>
                        <SelectItem value="లీటర్">లీటర్</SelectItem>
                        <SelectItem value="బాక్స్">బాక్స్</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{lang === 'te' ? 'ధర (₹)' : t('price') + ' (₹)'}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      placeholder="32.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{lang === 'te' ? 'స్టాక్' : t('stock')}</Label>
                    <Input
                      type="number"
                      min="0"
                      value={formData.quantityStock}
                      onChange={(e) => setFormData({ ...formData, quantityStock: e.target.value })}
                      placeholder="60"
                    />
                  </div>
                </div>

                {/* Live mandi price reference hint */}
                {marketHint && (
                  <div
                    className={`rounded-xl border px-3 py-2.5 text-sm ${
                      marketHint.level === 'low'
                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                        : marketHint.level === 'high'
                        ? 'border-red-200 bg-red-50 text-red-800'
                        : marketHint.level === 'fair'
                        ? 'border-green-200 bg-green-50 text-green-800'
                        : 'border-gray-200 bg-gray-50 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide">
                        {lang === 'te' ? 'మార్కెట్ ధర సూచన' : 'Market Price Reference'}
                      </span>
                      <Badge
                        variant="outline"
                        className={
                          marketHint.level === 'low'
                            ? 'border-amber-300 text-amber-800'
                            : marketHint.level === 'high'
                            ? 'border-red-300 text-red-800'
                            : marketHint.level === 'fair'
                            ? 'border-green-300 text-green-800'
                            : 'border-gray-300 text-gray-700'
                        }
                      >
                        {marketHint.level === 'low' && <TrendingDown className="h-3 w-3 mr-1" />}
                        {marketHint.level === 'high' && <TrendingUp className="h-3 w-3 mr-1" />}
                        {(marketHint.level === 'fair' || marketHint.level === 'none') && (
                          <Minus className="h-3 w-3 mr-1" />
                        )}
                        {marketHint.label}
                      </Badge>
                    </div>
                    <p className="text-xs mt-1.5">
                      {marketHint.ref.label}: {lang === 'te' ? 'సూచన ధర' : 'nearby mandi ref'}{' '}
                      <span className="font-semibold">₹{marketHint.ref.price}</span>
                      {formData.price ? (
                        <>
                          {' '}• {lang === 'te' ? 'మీ ధర' : 'your price'} <span className="font-semibold">₹{formData.price}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                )}

                <Button onClick={handleSubmit} className="w-full" disabled={isPending || saving}>
                  {isPending || saving
                    ? lang === 'te' ? 'సమర్పించడం...' : t('submit')
                    : editingProduct
                    ? lang === 'te' ? 'ఉత్పత్తిని నవీకరించండి' : t('updateProduct')
                    : lang === 'te' ? 'ఉత్పత్తిని చేర్చండి' : t('addProduct')}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder={lang === 'te' ? 'ఉత్పత్తులను శోధించండి...' : t('searchProducts')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="grid gap-4">
        {(Array.isArray(filteredProducts) ? filteredProducts : []).map((product) => (
          <Card key={product.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                    {product.images[0] ? (
                      <Image src={product.images[0]} alt={product.name} width={64} height={64} className="object-cover" />
                    ) : (
                      <span className="text-2xl">📦</span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold">{product.name}</h3>
                    <p className="text-sm text-muted-foreground">{product.description}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary">{product.category}</Badge>
                      <span className="text-sm text-muted-foreground">
                        {lang === 'te' ? 'స్టాక్:' : t('stockCount')} {product.quantityStock}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xl font-bold text-farmer-600">{formatCurrency(product.price)}</p>
                    <p className="text-sm text-muted-foreground">
                      {lang === 'te' ? 'ప్రతి' : t('perUnit')} {product.unit}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setTraceProduct(product)}
                      title={lang === 'te' ? 'QR ట్రేస్' : 'QR Trace'}
                    >
                      <QrCode className="h-4 w-4 mr-1" />
                      QR Trace
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => openEdit(product)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDelete(product)}
                      className="text-red-500 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(Array.isArray(filteredProducts) ? filteredProducts.length : 0) === 0 && (
        <p className="text-center text-muted-foreground">
          {lang === 'te' ? 'మీ ప్రకారం కలిగి ఉన్న ఉత్పత్తులు ఏమీ లేవు.' : t('noProductsFound')}
        </p>
      )}

      <ProductTraceabilityQR
        product={traceProduct}
        open={!!traceProduct}
        onOpenChange={(open) => !open && setTraceProduct(null)}
      />
    </div>
  )
}
