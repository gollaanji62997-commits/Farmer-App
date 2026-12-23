'use client'

import { useEffect, useRef, useState } from 'react'
import { Mic, CheckCircle2, X } from 'lucide-react'

type Listing = {
  id: string
  crop: string
  quantity: string
  price: string
  location: string
  quantity_kg: number
  price_per_kg: number
  village: string
  createdAt: string
  image_url?: string
}

const CROPS: Array<{ keys: string[]; value: string }> = [
  { keys: ['tomato', 'టమోటా'], value: 'Tomato / టమోటా' },
  { keys: ['chilli', 'mirchi', 'మిర్చి'], value: 'Chilli / మిర్చి' },
  { keys: ['onion', 'ఉల్లి', 'ఉల్లిపాయ'], value: 'Onion / ఉల్లి' },
  { keys: ['paddy', 'rice', 'వరి'], value: 'Paddy / వరి' },
  { keys: ['cotton', 'పత్తి'], value: 'Cotton / పత్తి' },
  { keys: ['jowar', 'జొన్న'], value: 'Jowar / జొన్న' },
  { keys: ['groundnut', 'వేరుశనగ'], value: 'Groundnut / వేరుశనగ' },
  { keys: ['turmeric', 'పసుపు'], value: 'Turmeric / పసుపు' },
  { keys: ['banana', 'అరటి'], value: 'Banana / అరటి' },
  { keys: ['ridge gourd', 'బీరకాయ'], value: 'Ridge Gourd / బీరకాయ' },
]

const LOCATIONS: Array<{ keys: string[]; value: string }> = [
  { keys: ['kothapalli', 'కొత్తపల్లి'], value: 'కొత్తపల్లి' },
  { keys: ['madanapalle', 'మదనపల్లె'], value: 'మదనపల్లె' },
  { keys: ['kurnool', 'కర్నూలు'], value: 'కర్నూలు' },
  { keys: ['nellore', 'నెల్లూరు'], value: 'నెల్లూరు' },
  { keys: ['anantapur', 'అనంతపురం'], value: 'అనంతపురం' },
  { keys: ['tirupati', 'తిరుపతి'], value: 'తిరుపతి' },
  { keys: ['kadapa', 'కడప'], value: 'కడప' },
  { keys: ['guntur', 'గుంటూరు'], value: 'గుంటూరు' },
  { keys: ['vijayawada', 'విజయవాడ'], value: 'విజయవాడ' },
  { keys: ['chittoor', 'చిత్తూరు'], value: 'చిత్తూరు' },
]

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
  సున్నా: 0, ఒకటి: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10,
  ఇరవై: 20, ముప్పై: 30, నలభై: 40, యాభై: 50, అరవై: 60, డెబ్బై: 70, ఎనభై: 80, తొంభై: 90, వంద: 100,
}

function wordToNumber(token: string): number | null {
  const cleaned = token.trim().toLowerCase()
  if (/^\d+$/.test(cleaned)) return Number(cleaned)
  return NUMBER_WORDS[cleaned] ?? null
}

function parseVoice(text: string): {
  crop: string
  quantity: string
  price: string
  location: string
  quantity_kg: number
  price_per_kg: number
  village: string
} {
  const lower = text.toLowerCase()
  let crop = ''
  for (const c of CROPS) {
    if (c.keys.some((k) => lower.includes(k.toLowerCase()))) {
      crop = c.value
      break
    }
  }

  let village = ''
  for (const l of LOCATIONS) {
    if (l.keys.some((k) => lower.includes(k.toLowerCase()))) {
      village = l.value
      break
    }
  }

  // Quantity number
  let quantityKg = 0
  const qtyMatch = text.match(/(\d+)\s*(kg|kgs|quintals?|కేజీలు|కేజీ|క్వింటాల్)/i)
  if (qtyMatch) {
    const unit = qtyMatch[2].toLowerCase()
    const q = Number(qtyMatch[1])
    if (unit.includes('quint') || unit.includes('క్వి')) quantityKg = q * 100
    else quantityKg = q
  } else {
    const firstNum = text.match(/\d+/)
    if (firstNum) quantityKg = Number(firstNum[0])
  }

  // Price per kg
  let pricePerKg = 0
  const priceMatch = text.match(/(\d+)\s*(?:\/?\s*kg|per kg|కేజీ)/i)
  if (priceMatch) pricePerKg = Number(priceMatch[1])
  else {
    const rupeesMatch = text.match(/(\d+)\s*రూపాయలు/)
    if (rupeesMatch) pricePerKg = Number(rupeesMatch[1])
    else {
      const wordMatch = text.match(/(\S+)\s*రూపాయలు/)
      if (wordMatch) {
        const n = wordToNumber(wordMatch[1])
        if (n != null) pricePerKg = n
      }
    }
  }
  if (!pricePerKg) {
    const nums = text.match(/\d+/g)
    if (nums && nums.length > 1) pricePerKg = Number(nums[1])
  }

  const quantity = quantityKg ? `${quantityKg} kg` : '50 kg'
  const price = pricePerKg ? `₹${pricePerKg} / kg` : '₹20 / kg'
  const location = village || 'కొత్తపల్లి, మదనపల్లె'

  if (!crop) crop = 'Tomato / టమోటా'
  if (!quantityKg) quantityKg = 50
  if (!pricePerKg) pricePerKg = 20
  if (!village) village = location

  return { crop, quantity, price, location, quantity_kg: quantityKg, price_per_kg: pricePerKg, village }
}

export default function SpeakToSellModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved?: (listing: Listing) => void }) {
  const [lang, setLang] = useState<'te' | 'en'>('te')
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [finalTranscript, setFinalTranscript] = useState('')
  const [crop, setCrop] = useState('')
  const [quantity, setQuantity] = useState('')
  const [price, setPrice] = useState('')
  const [location, setLocation] = useState('')
  const [quantityKg, setQuantityKg] = useState(0)
  const [pricePerKg, setPricePerKg] = useState(0)
  const [village, setVillage] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const speechRef = useRef<any>(null)
  const finalRef = useRef('')

  useEffect(() => {
    if (!open) return
    setSaved(false)
    setTranscript('')
    setFinalTranscript('')
    finalRef.current = ''
  }, [open])

  useEffect(() => {
    if (!finalTranscript) return
    const parsed = parseVoice(finalTranscript)
    setCrop(parsed.crop)
    setQuantity(parsed.quantity)
    setPrice(parsed.price)
    setLocation(parsed.location)
    setQuantityKg(parsed.quantity_kg)
    setPricePerKg(parsed.price_per_kg)
    setVillage(parsed.village)
  }, [finalTranscript])

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return
    try {
      const rec = new SR()
      rec.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      rec.continuous = true
      rec.interimResults = true
      rec.onresult = (e: any) => {
        let interim = ''
        let final = finalRef.current
        for (let i = e.resultIndex; i < e.results.length; i += 1) {
          const t = e.results[i][0]?.transcript || ''
          if (e.results[i].isFinal) final += t + ' '
          else interim += t
        }
        finalRef.current = final
        setFinalTranscript(final)
        setTranscript((final + interim).trim())
      }
      rec.onend = () => setListening(false)
      speechRef.current = rec
      setListening(true)
      rec.start()
    } catch {
      setListening(false)
    }
  }

  const stopVoice = () => {
    try {
      speechRef.current?.stop()
    } catch {
      // Ignore.
    }
    setListening(false)
  }

  const saveListing = async () => {
    if (listening) stopVoice()
    let imageUrl: string | undefined
    if (imageFile) {
      try {
        imageUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = () => reject(reader.error)
          reader.readAsDataURL(imageFile)
        })
      } catch {
        imageUrl = undefined
      }
    }
    const listing: Listing = {
      id: `lst-${Date.now()}`,
      crop,
      quantity,
      price,
      location,
      quantity_kg: quantityKg || 0,
      price_per_kg: pricePerKg || 0,
      village: village || location,
      createdAt: new Date().toISOString(),
      image_url: imageUrl,
    }
    try {
      const raw = localStorage.getItem('freshfarm-listings')
      const list = raw ? JSON.parse(raw) : []
      list.unshift(listing)
      localStorage.setItem('freshfarm-listings', JSON.stringify(list))
    } catch {
      // Ignore storage errors.
    }
    setSaved(true)
    onSaved?.(listing)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A2E23] p-5 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold">మాటలతో పంట అమ్మకం / Speak to Sell</h2>
          <button type="button" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5 text-white/60" />
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => setLang('te')} className={`rounded-full px-3 py-1 text-xs font-bold ${lang === 'te' ? 'bg-emerald-500 text-black' : 'bg-white/5 text-white/70'}`}>తెలుగు</button>
          <button type="button" onClick={() => setLang('en')} className={`rounded-full px-3 py-1 text-xs font-bold ${lang === 'en' ? 'bg-emerald-500 text-black' : 'bg-white/5 text-white/70'}`}>English</button>
        </div>

        <div className="mt-4 flex flex-col items-center">
          <button
            type="button"
            onClick={listening ? stopVoice : startVoice}
            className={`flex h-20 w-20 items-center justify-center rounded-full text-3xl shadow-lg ${listening ? 'bg-emerald-500 text-black animate-pulse' : 'bg-emerald-600 text-white'}`}
          >
            <Mic className="h-8 w-8" />
          </button>
          <p className="mt-2 text-xs font-bold text-white/70">{listening ? 'Listening... / వింటోంది...' : '🎙️ Speak Now / మాట్లాడండి'}</p>
        </div>

        {transcript && (
          <p className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/80">{transcript}</p>
        )}

        <div className="mt-4 space-y-3">
          <div>
            <label className="text-[10px] font-bold text-white/60">Crop Name / పంట</label>
            <input value={crop} onChange={(e) => setCrop(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-white/60">Quantity / బరువు (kg)</label>
            <input value={quantity} onChange={(e) => setQuantity(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-white/60">Price / ధర (per kg)</label>
            <input value={price} onChange={(e) => setPrice(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-white/60">Location / ఊరు</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-white/60">Image / చిత్రం (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null
                setImageFile(file)
                if (file) setImagePreview(URL.createObjectURL(file))
                else setImagePreview(null)
              }}
              className="mt-1 w-full text-xs text-white/80"
            />
            {imagePreview && (
              <img src={imagePreview} alt="preview" className="mt-2 h-24 w-full rounded-xl object-cover border border-white/10" />
            )}
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={stopVoice}
            disabled={!listening}
            className="flex-1 rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            Stop / ఆపు
          </button>
          <button
            type="button"
            onClick={saveListing}
            className="flex-1 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white"
          >
            {saved ? '✓ Posted / నమోదు అయింది' : 'Stop & Save / ఆపి సేవ్ చేయి'}
          </button>
        </div>
        {saved && (
          <div className="mt-3 flex items-center justify-center gap-2 text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-xs font-bold">Listing saved</span>
          </div>
        )}
      </div>
    </div>
  )
}