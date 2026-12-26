'use client'

import { useEffect, useRef, useState } from 'react'
import { addListing, type CropListing } from '@/lib/freshfarm-store'
import { useAuthStore } from '@/stores/auth-store'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { uploadCropImage } from '@/lib/crops'
import { isValidUuid } from '@/lib/utils'
import { Mic, Volume2, X, Image as ImageIcon, MapPin, Loader2 } from 'lucide-react'

type Lang = 'te' | 'en'

type VoiceSellModalProps = {
  open?: boolean
  onClose?: () => void
  onSaved?: (listing: CropListing) => void
}

const CROP_MAP: Record<string, string> = {
  tomato: 'Tomato',
  టమోటా: 'Tomato',
  onion: 'Onion',
  ఉల్లి: 'Onion',
  ఉల్లిపాయ: 'Onion',
  chilli: 'Chilli',
  chili: 'Chilli',
  మిర్చి: 'Chilli',
  మిరప: 'Chilli',
  paddy: 'Paddy',
  వరి: 'Paddy',
  rice: 'Paddy',
  jowar: 'Jowar',
  జొన్న: 'Jowar',
  cotton: 'Cotton',
  పత్తి: 'Cotton',
  potato: 'Potato',
  బంగాళాదుంప: 'Potato',
}

const NUMBER_WORDS: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
  six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
  twenty: '20', thirty: '30', forty: '40', fifty: '50', sixty: '60',
  seventy: '70', eighty: '80', ninety: '90', hundred: '100',
  ఒకటి: '1', రెండు: '2', మూడు: '3', నాలుగు: '4', ఐదు: '5',
  ఆరు: '6', ఏడు: '7', ఎనిమిది: '8', తొమ్మిది: '9', పది: '10',
  ఇరవై: '20', ముప్పై: '30', నలభై: '40', యాభై: '50', అరవై: '60',
  డెబ్బై: '70', ఎనభై: '80', తొంభై: '90', వంద: '100',
}

const CROP_CHIPS = [
  { te: 'టమోటా', en: 'Tomato' },
  { te: 'ఉల్లి', en: 'Onion' },
  { te: 'మిర్చి', en: 'Chilli' },
  { te: 'వరి', en: 'Paddy' },
  { te: 'పత్తి', en: 'Cotton' },
  { te: 'బంగాళాదుంప', en: 'Potato' },
]

function normalizeTranscript(text: string): string {
  const tokens = text.trim().split(/\s+/).filter(Boolean)
  const out: string[] = []
  for (const tok of tokens) {
    const prev = out[out.length - 1]
    if (prev && prev.toLowerCase() === tok.toLowerCase()) continue
    out.push(tok)
  }
  return out.join(' ')
}

function replaceNumberWords(text: string): string {
  let result = text
  for (const [word, num] of Object.entries(NUMBER_WORDS)) {
    const re = new RegExp(`\\b${word}\\b`, 'gi')
    result = result.replace(re, num)
  }
  return result
}

function parseTranscript(transcript: string): {
  crop?: string
  quantityKg?: number
  pricePerKg?: number
  village?: string
} {
  const cleaned = normalizeTranscript(transcript)
  const lowered = cleaned.toLowerCase()
  const numericText = replaceNumberWords(cleaned)

  let crop: string | undefined
  for (const [key, value] of Object.entries(CROP_MAP)) {
    if (lowered.includes(key.toLowerCase())) {
      crop = value
      break
    }
  }

  let quantityKg: number | undefined
  const qtyMatch =
    numericText.match(/(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|కిలో|కిలోలు|కేజీ)/i) ||
    numericText.match(/quantity\s*(\d+(?:\.\d+)?)/i) ||
    numericText.match(/(\d+(?:\.\d+)?)\s*(?:కేజీలు)/i)
  if (qtyMatch && qtyMatch[1]) quantityKg = parseFloat(qtyMatch[1])

  let pricePerKg: number | undefined
  const priceMatch =
    numericText.match(/(?:rs|₹|price|rupees?|రూపాయలు|ధర)\s*(\d+(?:\.\d+)?)/i) ||
    numericText.match(/(\d+(?:\.\d+)?)\s*(?:rs|₹|\/kg|రూపాయలు|rupees?)/i)
  if (priceMatch && priceMatch[1]) pricePerKg = parseFloat(priceMatch[1])

  const nums = numericText.match(/\d+(?:\.\d+)?/g) || []
  if (quantityKg === undefined && nums.length > 0 && nums[0]) quantityKg = parseFloat(nums[0])
  if (pricePerKg === undefined && nums.length > 1 && nums[1]) pricePerKg = parseFloat(nums[1])

  let village: string | undefined
  const villageMatch = cleaned.match(/(?:village|గ్రామం|location|ప్రాంతం|ఊరు|place)\s+([A-Za-z\u0C00-\u0C7F]+)/i)
  if (villageMatch && villageMatch[1]) village = villageMatch[1]
  else {
    const villageMatch2 = cleaned.match(/([A-Za-z\u0C00-\u0C7F]+)\s+(?:village|గ్రామం|ఊరు)/i)
    if (villageMatch2 && villageMatch2[1]) village = villageMatch2[1]
  }

  return { crop, quantityKg, pricePerKg, village }
}

export default function VoiceSellModal({ open = true, onClose, onSaved }: VoiceSellModalProps) {
  const authUser = useAuthStore((s) => s.user)
  const [lang, setLang] = useState<Lang>('te')
  const [supported, setSupported] = useState(true)
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const [reviewMode, setReviewMode] = useState(false)
  const [parsing, setParsing] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  const [crop, setCrop] = useState('')
  const [quantityKg, setQuantityKg] = useState<string>('')
  const [pricePerKg, setPricePerKg] = useState<string>('')
  const [village, setVillage] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [gpsLoading, setGpsLoading] = useState(false)
  const [toast, setToast] = useState('')

  const recognitionRef = useRef<any>(null)
  const transcriptRef = useRef('')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      setSupported(false)
      return
    }
    const rec = new SR()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = 'te-IN'
    rec.onresult = (e: any) => {
      let currentFinal = ''
      let interimChunk = ''
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) currentFinal += res[0].transcript + ' '
        else interimChunk += res[0].transcript
      }
      transcriptRef.current = currentFinal.trim()
      setTranscript(transcriptRef.current)
      setInterim(interimChunk.trim())
    }
    rec.onerror = (e: any) => {
      if (e?.error === 'not-allowed') {
        setError(lang === 'te' ? 'మైక్రోఫోన్ అనుమతి లేదు.' : 'Microphone permission denied.')
      }
    }
    rec.onend = () => {
      setListening(false)
      setInterim('')
    }
    recognitionRef.current = rec
    return () => {
      try { rec.stop() } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const simulateSpeakAgain = () => {
    setError('')
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      setSupported(false)
      return
    }
    setListening(true)
    setInterim('')
    const rec = new SR()
    rec.lang = 'te-IN'
    rec.continuous = false
    rec.interimResults = true
    let finalText = ''
    rec.onresult = (e: any) => {
      let interimChunk = ''
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) finalText += res[0].transcript + ' '
        else interimChunk += res[0].transcript
      }
      setTranscript(finalText.trim())
      setInterim(interimChunk.trim())
    }
    rec.onerror = (e: any) => {
      if (e?.error === 'not-allowed') {
        setError(lang === 'te' ? 'మైక్రోఫోన్ అనుమతి లేదు.' : 'Microphone permission denied.')
      }
    }
    rec.onend = () => {
      setListening(false)
      setInterim('')
      const parsed = parseTranscript(finalText || transcript)
      if (parsed.crop) setCrop(parsed.crop)
      if (parsed.quantityKg !== undefined) setQuantityKg(String(parsed.quantityKg))
      if (parsed.pricePerKg !== undefined) setPricePerKg(String(parsed.pricePerKg))
      if (parsed.village) setVillage(parsed.village)
      setReviewMode(true)
    }
    try {
      rec.start()
    } catch {
      setListening(false)
    }
  }

  const fillGpsLocation = () => {
    setError('')
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError(lang === 'te' ? 'GPS మద్దతు లేదు.' : 'Geolocation not supported.')
      return
    }
    setGpsLoading(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
          )
          const data = await res.json().catch(() => null)
          const addr = (data?.address ?? {}) as Record<string, string>
          const name =
            addr.village || addr.town || addr.city || addr.suburb || addr.hamlet || addr.county || ''
          if (name) setVillage(name)
          else setError(lang === 'te' ? 'ఊరు కనుగొనబడలేదు.' : 'Could not find village.')
        } catch {
          setError(lang === 'te' ? 'ఊరు పొందడంలో లోపం.' : 'Could not fetch location.')
        } finally {
          setGpsLoading(false)
        }
      },
      (err) => {
        setGpsLoading(false)
        setError(err?.message || (lang === 'te' ? 'GPS లోపం.' : 'GPS error.'))
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const readBack = () => {
    const q = parseFloat(quantityKg) || 0
    const p = parseFloat(pricePerKg) || 0
    const total = q * p
    const text =
      lang === 'te'
        ? `${crop}. పరిమాణం ${q} కిలోలు. ధర ${p} రూపాయలు. గ్రామం ${village}. మొత్తం ${total} రూపాయలు.`
        : `${crop}. Quantity ${q} kg. Price ${p} rupees per kg. Village ${village}. Total ${total} rupees.`
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
        const u = new SpeechSynthesisUtterance(text)
        u.lang = lang === 'te' ? 'te-IN' : 'en-IN'
        window.speechSynthesis.speak(u)
      } catch {
        // ignore
      }
    }
  }

  const submitCropListing = async () => {
    setError('')
    const q = parseFloat(quantityKg)
    const p = parseFloat(pricePerKg)
    if (!crop) {
      setError(lang === 'te' ? 'పంట పేరు వేయండి.' : 'Enter crop name.')
      return
    }
    if (isNaN(q) || q <= 0) {
      setError(lang === 'te' ? 'పరిమాణం వేయండి.' : 'Enter quantity.')
      return
    }
    if (isNaN(p) || p <= 0) {
      setError(lang === 'te' ? 'ధర వేయండి.' : 'Enter price.')
      return
    }
    setSaving(true)
    try {
      let imageUrl: string | undefined
      if (imageFile) {
        try {
          imageUrl = await uploadCropImage(imageFile)
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not upload image')
          setSaving(false)
          return
        }
      }
      let farmerName = authUser?.name || 'Farmer'
      let farmerId: string | null = authUser?.id ?? null
      let userVillage = village
      try {
        const raw = localStorage.getItem('ff_user')
        if (raw) {
          const u = JSON.parse(raw)
          if (u?.name && !authUser?.name) farmerName = u.name
          if (!farmerId && u?.id) farmerId = String(u.id)
          if (!userVillage && u?.village) userVillage = u.village
          if (!userVillage && u?.address) userVillage = u.address
        }
      } catch {
        // ignore
      }
      if (!userVillage && authUser?.address) userVillage = authUser.address
      const villageValue = userVillage || village || 'Village'

      let newId = crypto.randomUUID()
      if (isSupabaseConfigured) {
        const cropPayload: Record<string, unknown> = {
          farmer_name: farmerName,
          crop_name: crop,
          price_per_kg: p,
          quantity_kg: q,
          location: villageValue,
          village: villageValue,
        }
        if (imageUrl) cropPayload.image_url = imageUrl
        if (farmerId && isValidUuid(farmerId)) cropPayload.farmer_id = farmerId

        let cropData: any = null
        let cropError: any = null
        let currentCropPayload: Record<string, unknown> = { ...cropPayload }
        for (let attempt = 0; attempt < 10; attempt++) {
          const result = await supabase
            .from('crops')
            .insert([currentCropPayload])
            .select()
            .single()
          cropData = result.data
          cropError = result.error
          if (!cropError) break
          const msg = cropError.message || ''
          const match =
            msg.match(/Could not find the '([^']+)' column/) ||
            msg.match(/column [^.]*\.(\w+) does not exist/)
          const missingCol = match?.[1]
          if (missingCol && Object.prototype.hasOwnProperty.call(currentCropPayload, missingCol)) {
            delete currentCropPayload[missingCol]
            continue
          }
          break
        }
        if (cropError) throw new Error(cropError.message || 'Could not save crop')
        if (cropData?.id) newId = String(cropData.id)

        const lotPayload: Record<string, unknown> = {
          id: crypto.randomUUID(),
          farmer_name: farmerName,
          crop_name: crop,
          price_per_kg: p,
          quantity_kg: q,
          location: villageValue,
          village: villageValue,
          district: villageValue,
        }
        if (imageUrl) lotPayload.image_url = imageUrl
        if (farmerId && isValidUuid(farmerId)) lotPayload.farmer_id = farmerId

        let lotError: any = null
        let currentLotPayload: Record<string, unknown> = { ...lotPayload }
        for (let attempt = 0; attempt < 10; attempt++) {
          const result = await supabase.from('harvest_lots').insert([currentLotPayload])
          lotError = result.error
          if (!lotError) break
          const msg = lotError.message || ''
          const match =
            msg.match(/Could not find the '([^']+)' column/) ||
            msg.match(/column [^.]*\.(\w+) does not exist/)
          const missingCol = match?.[1]
          if (missingCol && Object.prototype.hasOwnProperty.call(currentLotPayload, missingCol)) {
            delete currentLotPayload[missingCol]
            continue
          }
          break
        }
        if (lotError) throw new Error(lotError.message || 'Could not save harvest lot')
      }

      const listing: CropListing = {
        id: newId,
        farmerName,
        village: villageValue,
        crop,
        quantityKg: q,
        pricePerKg: p,
        createdAt: new Date().toISOString(),
        status: 'Available',
      }
      try {
        addListing(listing)
      } catch {
        // ignore
      }
      setSaved(true)
      setToast(lang === 'te' ? '✅ పంట విజయవంతంగా లిస్ట్ చేయబడింది!' : '✅ Listing saved successfully!')
      onSaved?.(listing)
      setTimeout(() => {
        setToast('')
        onClose?.()
      }, 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save listing')
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const total = (parseFloat(quantityKg) || 0) * (parseFloat(pricePerKg) || 0)

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-lg border border-gray-100 overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="bg-[#1B4D3E] text-white px-4 py-3 flex items-center justify-between">
          <p className="text-lg font-extrabold">🎙️ మాట్లాడి అమ్మండి</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
              className="h-8 px-3 rounded-full bg-white/20 text-xs font-bold"
            >
              {lang === 'te' ? 'EN' : 'TE'}
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 inline-flex items-center justify-center rounded-full bg-white/20"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {toast && (
          <div className="mx-4 mt-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm font-bold text-emerald-700">
            {toast}
          </div>
        )}
        <div className="p-4 space-y-4">
          {!supported && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
              {lang === 'te'
                ? 'ఈ బ్రౌజర్ వాయిస్ గుర్తింపును సపోర్ట్ చేయదు.'
                : 'This browser does not support voice recognition.'}
            </div>
          )}

          {/* 4-field voice summary grid */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-gray-50 border border-gray-100 p-2">
              <p className="text-[10px] text-gray-500">{lang === 'te' ? 'పంట' : 'Crop'}</p>
              <p className="text-sm font-bold text-gray-900 truncate">{crop || '—'}</p>
            </div>
            <div className="rounded-xl bg-gray-50 border border-gray-100 p-2">
              <p className="text-[10px] text-gray-500">{lang === 'te' ? 'పరిమాణం' : 'Qty (kg)'}</p>
              <p className="text-sm font-bold text-gray-900 truncate">{quantityKg ? `${quantityKg} kg` : '—'}</p>
            </div>
            <div className="rounded-xl bg-gray-50 border border-gray-100 p-2">
              <p className="text-[10px] text-gray-500">{lang === 'te' ? 'ధర' : 'Price'}</p>
              <p className="text-sm font-bold text-gray-900 truncate">{pricePerKg ? `₹${pricePerKg}/kg` : '—'}</p>
            </div>
            <div className="rounded-xl bg-gray-50 border border-gray-100 p-2">
              <p className="text-[10px] text-gray-500">{lang === 'te' ? 'ఊరు' : 'Village'}</p>
              <p className="text-sm font-bold text-gray-900 truncate">{village || '—'}</p>
            </div>
          </div>

          {/* inline amber missing-village warning */}
          {!village && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-2 text-xs text-amber-800">
              {lang === 'te' ? 'ఊరు లేదు — GPS ఉపయోగించండి లేదా మాన్యువల్‌గా వేయండి.' : 'Village missing — use GPS or enter manually.'}
            </div>
          )}

          {/* transcript */}
          {(transcript || interim) && (
            <div className="rounded-xl bg-gray-50 border border-gray-100 p-3 min-h-[60px] text-sm text-gray-700">
              <span>{transcript}</span>{' '}
              <span className="text-gray-400 italic">{interim}</span>
            </div>
          )}

          {/* Speak button */}
          <button
            type="button"
            onClick={simulateSpeakAgain}
            disabled={listening}
            className="w-full h-12 rounded-full bg-[#1B4D3E] text-white font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Mic className="h-5 w-5" />
            {listening
              ? (lang === 'te' ? 'వింటోంది...' : 'Listening...')
              : (lang === 'te' ? 'మాట్లాడండి' : 'Speak')}
          </button>

          {/* quick-tap Telugu crop chips */}
          <div>
            <p className="text-xs font-bold text-gray-700 mb-1">{lang === 'te' ? 'పంట ఎంచుకోండి' : 'Quick crops'}</p>
            <div className="flex flex-wrap gap-2">
              {CROP_CHIPS.map((c) => (
                <button
                  key={c.en}
                  type="button"
                  onClick={() => setCrop(c.en)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                    crop === c.en ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]' : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  {c.te}
                </button>
              ))}
            </div>
          </div>

          {/* 2-column qty/price inputs */}
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold text-gray-700">
              {lang === 'te' ? 'పరిమాణం (kg)' : 'Quantity (kg)'}
              <input
                type="number"
                value={quantityKg}
                onChange={(e) => setQuantityKg(e.target.value)}
                className="mt-1 w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
              />
            </label>
            <label className="text-xs font-bold text-gray-700">
              {lang === 'te' ? 'ధర (₹/kg)' : 'Price (₹/kg)'}
              <input
                type="number"
                value={pricePerKg}
                onChange={(e) => setPricePerKg(e.target.value)}
                className="mt-1 w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
              />
            </label>
          </div>

          {/* village input + GPS */}
          <div className="flex gap-2">
            <input
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder={lang === 'te' ? 'ఊరు' : 'Village'}
              className="flex-1 h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
            />
            <button
              type="button"
              onClick={fillGpsLocation}
              disabled={gpsLoading}
              className="h-11 px-3 rounded-xl bg-gray-100 text-gray-800 font-bold inline-flex items-center gap-1 disabled:opacity-50"
            >
              {gpsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
              GPS
            </button>
          </div>

          {/* dashed photo upload card */}
          <label className="block border-2 border-dashed border-gray-300 rounded-xl p-4 text-center cursor-pointer">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null
                setImageFile(file)
                if (file) setImagePreview(URL.createObjectURL(file))
                else setImagePreview(null)
              }}
            />
            {imagePreview ? (
              <img src={imagePreview} alt="preview" className="h-32 w-full rounded-xl object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-1 text-gray-500">
                <ImageIcon className="h-6 w-6" />
                <span className="text-xs font-bold">{lang === 'te' ? 'ఫోటో అప్లోడ్ (ఐచ్ఛికం)' : 'Upload photo (optional)'}</span>
              </div>
            )}
          </label>

          {/* live estimated total */}
          <div className="rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
            {lang === 'te' ? 'అంచనా మొత్తం' : 'Estimated Total'}: ₹{total.toFixed(0)}
          </div>

          {/* Read Aloud button */}
          <button
            type="button"
            onClick={readBack}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#1B4D3E]"
          >
            <Volume2 className="h-4 w-4" /> 🔊 {lang === 'te' ? 'వినండి (Read Aloud)' : 'Read Aloud'}
          </button>

          {error && <p className="text-sm text-red-600">{error}</p>}

          {saved ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm font-bold text-emerald-700">
              ✅ {lang === 'te' ? 'పంట విజయవంతంగా లిస్ట్ చేయబడింది!' : 'Listing saved successfully!'}
            </div>
          ) : (
            <button
              type="button"
              onClick={submitCropListing}
              disabled={saving}
              className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold disabled:opacity-50"
            >
              {saving
                ? (lang === 'te' ? 'సేవ్ చేస్తున్నాం...' : 'Saving...')
                : (lang === 'te' ? 'పంటను లిస్ట్ చేయి' : 'Save Listing')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
