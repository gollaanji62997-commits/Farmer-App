'use client'

import { useEffect, useRef, useState } from 'react'
import { addListing, type CropListing } from '@/lib/freshfarm-store'
import { useAuthStore } from '@/stores/auth-store'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { uploadCropImage } from '@/lib/crops'
import { isValidUuid } from '@/lib/utils'
import { Mic, Pause, RotateCcw, Check, Volume2, X, Image as ImageIcon } from 'lucide-react'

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
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  twenty: '20',
  thirty: '30',
  forty: '40',
  fifty: '50',
  sixty: '60',
  seventy: '70',
  eighty: '80',
  ninety: '90',
  hundred: '100',
  ఒకటి: '1',
  రెండు: '2',
  మూడు: '3',
  నాలుగు: '4',
  ఐదు: '5',
  ఆరు: '6',
  ఏడు: '7',
  ఎనిమిది: '8',
  తొమ్మిది: '9',
  పది: '10',
  ఇరవై: '20',
  ముప్పై: '30',
  నలభై: '40',
  యాభై: '50',
  అరవై: '60',
  డెబ్బై: '70',
  ఎనభై: '80',
  తొంభై: '90',
  వంద: '100',
}

function normalizeTranscript(text: string): string {
  const tokens = text.trim().split(/\s+/).filter(Boolean)
  const out: string[] = []
  for (const tok of tokens) {
    const prev = out[out.length - 1]
    if (prev && prev.toLowerCase() === tok.toLowerCase()) continue
    out.push(tok)
  }
  // also dedup repeated syllables inside a token like "టమోటాటమోటా"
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

  // quantity: number followed by kg/kilo/కిలో or first number
  let quantityKg: number | undefined
  const qtyMatch =
    numericText.match(/(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|కిలో|కిలోలు|కేజీ)/i) ||
    numericText.match(/quantity\s*(\d+(?:\.\d+)?)/i) ||
    numericText.match(/(\d+(?:\.\d+)?)\s*(?:కేజీలు)/i)
  if (qtyMatch && qtyMatch[1]) quantityKg = parseFloat(qtyMatch[1])

  // price: number near price keywords
  let pricePerKg: number | undefined
  const priceMatch =
    numericText.match(/(?:rs|₹|price|rupees?|రూపాయలు|ధర)\s*(\d+(?:\.\d+)?)/i) ||
    numericText.match(/(\d+(?:\.\d+)?)\s*(?:rs|₹|\/kg|రూపాయలు|rupees?)/i)
  if (priceMatch && priceMatch[1]) pricePerKg = parseFloat(priceMatch[1])

  // if only one number present and quantity missing, use it for quantity
  const nums = numericText.match(/\d+(?:\.\d+)?/g) || []
  if (quantityKg === undefined && nums.length > 0 && nums[0]) quantityKg = parseFloat(nums[0])
  if (pricePerKg === undefined && nums.length > 1 && nums[1]) pricePerKg = parseFloat(nums[1])

  // village extraction: keyword before or after name
  let village: string | undefined
  const villageMatch =
    cleaned.match(/(?:village|గ్రామం|location|ప్రాంతం|ఊరు|place)\s+([A-Za-z\u0C00-\u0C7F]+)/i)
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
  const [paused, setPaused] = useState(false)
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

  const recognitionRef = useRef<any>(null)
  const shouldListenRef = useRef(false)
  const transcriptRef = useRef('')
  const sessionBaseRef = useRef('')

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
    rec.lang = lang === 'te' ? 'te-IN' : 'en-IN'

    rec.onresult = (e: any) => {
      let currentFinal = ''
      let interimChunk = ''
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) currentFinal += res[0].transcript + ' '
        else interimChunk += res[0].transcript
      }
      const base = sessionBaseRef.current
      transcriptRef.current = [base, currentFinal.trim()].filter(Boolean).join(' ').trim()
      setTranscript(transcriptRef.current)
      setInterim(interimChunk.trim())
    }

    rec.onerror = (e: any) => {
      if (e?.error === 'not-allowed') {
        setError(
          lang === 'te'
            ? 'మైక్రోఫోన్ అనుమతి లేదు. బ్రౌజర్ సెట్టింగ్స్ లో అనుమతి ఇవ్వండి.'
            : 'Microphone permission denied. Please allow it in browser settings.',
        )
      }
    }

    rec.onend = () => {
      setListening(false)
      setInterim('')
    }

    recognitionRef.current = rec

    return () => {
      try {
        rec.stop()
      } catch {
        // ignore
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang])

  // keep rec.lang in sync
  useEffect(() => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = lang === 'te' ? 'te-IN' : 'en-IN'
    }
  }, [lang])

  const startListening = () => {
    setError('')
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
    sessionBaseRef.current = transcriptRef.current
    setInterim('')
    setListening(true)
    try {
      recognitionRef.current?.start()
    } catch {
      setListening(false)
    }
  }

  const pauseListening = () => {
    setListening(false)
    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore
    }
  }

  const resumeListening = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
    sessionBaseRef.current = transcriptRef.current
    setInterim('')
    setListening(true)
    try {
      recognitionRef.current?.start()
    } catch {
      setListening(false)
    }
  }

  const retryListening = () => {
    transcriptRef.current = ''
    sessionBaseRef.current = ''
    setTranscript('')
    setInterim('')
    setCrop('')
    setQuantityKg('')
    setPricePerKg('')
    setVillage('')
    setImageFile(null)
    setImagePreview(null)
    setReviewMode(false)
    setSaved(false)
    setError('')
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore
    }
    setTimeout(() => {
      sessionBaseRef.current = ''
      setListening(true)
      try {
        recognitionRef.current?.start()
      } catch {
        setListening(false)
      }
    }, 200)
  }

  const stopAndDone = async () => {
    setListening(false)
    setInterim('')
    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore
    }
    const fullTranscript = transcriptRef.current.trim()
    if (!fullTranscript) {
      setReviewMode(true)
      return
    }
    setParsing(true)
    try {
      const res = await fetch('/api/parse-voice-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: fullTranscript }),
      })
      const data = await res.json().catch(() => null)
      if (res.ok && data) {
        if (data.cropName) setCrop(data.cropName)
        if (data.quantity !== null && data.quantity !== undefined) setQuantityKg(String(data.quantity))
        if (data.pricePerUnit !== null && data.pricePerUnit !== undefined) setPricePerKg(String(data.pricePerUnit))
        if (data.village) setVillage(data.village)
      }
    } catch {
      // ignore parsing errors; user can edit manually
    } finally {
      setParsing(false)
      setConfirmed(false)
      setReviewMode(true)
    }
  }

  const appendSpeak = () => {
    // allow speaking again without losing fields
    setReviewMode(false)
    startListening()
  }

  const handleSave = async () => {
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

        // Insert, retrying without any column the database does not have.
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
      onSaved?.(listing)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save listing')
    } finally {
      setSaving(false)
    }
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

  if (!open) return null

  const total = (parseFloat(quantityKg) || 0) * (parseFloat(pricePerKg) || 0)

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <p className="text-lg font-extrabold text-gray-900">
            🎙️ {lang === 'te' ? 'మాట్లాడి అమ్మండి' : 'Speak to Sell'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
              className="h-8 px-3 rounded-full border border-gray-200 text-xs font-bold"
            >
              {lang === 'te' ? 'EN' : 'TE'}
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {!supported && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
            {lang === 'te'
              ? 'ఈ బ్రౌజర్ వాయిస్ గుర్తింపును సపోర్ట్ చేయదు. దయచేసి క్రింద మాన్యువల్‌గా వేయండి.'
              : 'This browser does not support voice recognition. Please enter details manually below.'}
          </div>
        )}

        {supported && !reviewMode && (
          <>
            <div className="rounded-xl bg-gray-50 border border-gray-100 p-3 min-h-[80px] text-sm text-gray-700">
              {transcript || interim ? (
                <>
                  <span>{transcript}</span>{' '}
                  <span className="text-gray-400 italic">{interim}</span>
                </>
              ) : (
                <span className="text-gray-400">
                  {lang === 'te' ? 'మాట్లాడండి... (ఇక్కడ కనిపిస్తుంది)' : 'Start speaking... (text appears here)'}
                </span>
              )}
            </div>

            {!listening ? (
              <button
                type="button"
                onClick={startListening}
                className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold inline-flex items-center justify-center gap-2"
              >
                <Mic className="h-5 w-5" />
                🎙️ {lang === 'te' ? 'మాట్లాడండి' : 'Start Speaking'}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopAndDone}
                disabled={parsing}
                className="w-full h-12 rounded-full bg-amber-500 text-white font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Check className="h-5 w-5" />
                {parsing ? (lang === 'te' ? 'పార్స్ చేస్తున్నాం...' : 'Parsing...') : (lang === 'te' ? 'పూర్తి అయింది - నింపు' : 'Done / Stop')}
              </button>
            )}

            {listening && (
              <p className="text-xs text-center text-emerald-600 font-bold animate-pulse">
                🔴 {lang === 'te' ? 'వింటోంది... (మీరు ఆపే వరకు ఆగదు)' : 'Listening... (will not auto-stop)'}
              </p>
            )}
          </>
        )}

        {reviewMode && (
          <div className="space-y-3">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 space-y-2">
              <p className="text-sm font-bold text-gray-900">
                {lang === 'te' ? 'సరిచూడండి (పంట, బరువు, ధర, ఊరు)' : 'Review (Crop, Weight, Price, Village)'}
              </p>
              <div className="grid gap-1 text-sm">
                <div className={`rounded-lg px-3 py-2 ${!crop ? 'bg-amber-100 text-amber-800' : 'bg-white text-gray-800'}`}>
                  {lang === 'te' ? 'పంట' : 'Crop'}: {crop || (lang === 'te' ? 'లేదు' : 'missing')}
                </div>
                <div className={`rounded-lg px-3 py-2 ${!quantityKg ? 'bg-amber-100 text-amber-800' : 'bg-white text-gray-800'}`}>
                  {lang === 'te' ? 'బరువు' : 'Weight'}: {quantityKg ? `${quantityKg} kg` : (lang === 'te' ? 'లేదు' : 'missing')}
                </div>
                <div className={`rounded-lg px-3 py-2 ${!pricePerKg ? 'bg-amber-100 text-amber-800' : 'bg-white text-gray-800'}`}>
                  {lang === 'te' ? 'ధర' : 'Price'}: {pricePerKg ? `₹${pricePerKg}/kg` : (lang === 'te' ? 'లేదు' : 'missing')}
                </div>
                <div className={`rounded-lg px-3 py-2 ${!village ? 'bg-amber-100 text-amber-800' : 'bg-white text-gray-800'}`}>
                  {lang === 'te' ? 'ఊరు' : 'Village'}: {village || (lang === 'te' ? 'లేదు' : 'missing')}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmed(true)}
                  className="rounded-xl bg-[#16A34A] text-white px-3 py-2 text-xs font-bold"
                >
                  {lang === 'te' ? 'సరిగ్గా ఉంది (Confirm & Fill Form)' : 'Confirm & Fill Form (సరిగ్గా ఉంది)'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmed(true)}
                  className="rounded-xl bg-gray-200 text-gray-800 px-3 py-2 text-xs font-bold"
                >
                  {lang === 'te' ? 'మార్చు (Edit Manually)' : 'Edit Manually (మార్చు)'}
                </button>
                <button
                  type="button"
                  onClick={retryListening}
                  className="rounded-xl bg-amber-500 text-white px-3 py-2 text-xs font-bold"
                >
                  {lang === 'te' ? 'మళ్లీ చెప్పు (Speak Again)' : 'Speak Again (మళ్లీ చెప్పు)'}
                </button>
              </div>
              {confirmed && (
                <p className="text-xs text-emerald-700 font-bold">{lang === 'te' ? 'ధృవీకరించబడింది. క్రింద సవరించి సేవ్ చేయండి.' : 'Confirmed. Edit below and save.'}</p>
              )}
            </div>
            <p className="text-sm font-bold text-gray-900">
              {lang === 'te' ? 'సరిచూడండి & సవరించండి' : 'Review & Edit'}
            </p>
            <div className="grid gap-3">
              <label className="text-xs font-bold text-gray-700">
                {lang === 'te' ? 'పంట' : 'Crop'}
                <input
                  value={crop}
                  onChange={(e) => setCrop(e.target.value)}
                  className="mt-1 w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
                />
              </label>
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
              <label className="text-xs font-bold text-gray-700">
                {lang === 'te' ? 'గ్రామం' : 'Village'}
                <input
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="mt-1 w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
                />
              </label>
              <label className="text-xs font-bold text-gray-700">
                {lang === 'te' ? 'చిత్రం (ఐచ్ఛికం)' : 'Image (optional)'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null
                    setImageFile(file)
                    if (file) setImagePreview(URL.createObjectURL(file))
                    else setImagePreview(null)
                  }}
                  className="mt-1 w-full text-sm text-gray-700"
                />
              </label>
              {imagePreview && (
                <div className="relative">
                  <img src={imagePreview} alt="preview" className="h-32 w-full rounded-xl object-cover border border-gray-200" />
                  <button
                    type="button"
                    onClick={() => { setImageFile(null); setImagePreview(null) }}
                    className="absolute top-2 right-2 rounded-full bg-white/80 p-1 text-gray-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              <div className="rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
                {lang === 'te' ? 'అంచనా మొత్తం' : 'Estimated Total'}: ₹{total.toFixed(0)}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={readBack}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#16A34A]"
              >
                <Volume2 className="h-4 w-4" /> 🔊 {lang === 'te' ? 'వినండి' : 'Read Back'}
              </button>
              <button
                type="button"
                onClick={appendSpeak}
                className="inline-flex items-center gap-2 text-sm font-bold text-gray-700"
              >
                <Mic className="h-4 w-4" /> {lang === 'te' ? 'మళ్లీ చెప్పు (జోడించు)' : 'Speak Again (Append)'}
              </button>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            {saved ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm font-bold text-emerald-700">
                ✅ {lang === 'te' ? 'పంట విజయవంతంగా లిస్ట్ చేయబడింది!' : 'Listing saved successfully!'}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold disabled:opacity-50"
              >
                {saving
                  ? lang === 'te'
                    ? 'సేవ్ చేస్తున్నాం...'
                    : 'Saving...'
                  : lang === 'te'
                  ? 'పంటను లిస్ట్ చేయి'
                  : 'Save Listing'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}