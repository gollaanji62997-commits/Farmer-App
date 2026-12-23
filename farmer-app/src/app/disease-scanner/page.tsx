'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  Search,
  RotateCcw,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  Sprout,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react'

type Lang = 'te' | 'en'

type MedicineRow = {
  active_ingredient?: string | null
  formulation?: string | null
  dose_per_acre?: string | null
  water_per_acre?: string | null
  max_sprays?: string | null
  days_before_harvest?: string | null
  safety_te?: string | null
  source_url?: string | null
  source_date?: string | null
}

type ScanResult = {
  isPlant: boolean
  status: 'INVALID_IMAGE' | 'HEALTHY' | 'DISEASED'
  message_te?: string
  message_en?: string
  crop?: string
  crop_key?: string
  disease?: string
  disease_key?: string
  confidence?: string
  severity?: string
  cause_te?: string
  cause_en?: string
  treatment_te?: string
  treatment_en?: string
  advice_te?: string
  medicine?: MedicineRow | null
  medicine_message?: string
  symptoms_te?: string
  seen_te?: string
}

type HistoryItem = {
  id: string
  crop: string
  disease: string
  status: string
  confidence: number
  imageDataUrl: string
  createdAt: string
}

const HISTORY_KEY = 'ff_crop_scans'
const MEDICINE_FALLBACK_TEXT = 'మందు కోసం వ్యవసాయ అధికారిని సంప్రదించండి. 1800-180-1551'

export default function DiseaseScannerPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null)
  const [imageBase64, setImageBase64] = useState<string | null>(null)
  const [mimeType, setMimeType] = useState<string>('image/jpeg')
  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])

  const cameraInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          // Remove the old ceiling-fan misclassified as Tomato record.
          const cleaned = (parsed as HistoryItem[]).filter(
            (h) => !(h && h.crop === 'Tomato' && (String(h.disease || '').toLowerCase().includes('leaf spot') || h.confidence === 74)),
          )
          setHistory(cleaned)
          try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(cleaned))
          } catch {
            // ignore
          }
        }
      }
    } catch {
      setHistory([])
    }
  }, [])

  const handleFile = (file: File | null) => {
    if (!file) return
    setMimeType(file.type || 'image/jpeg')
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      setImageDataUrl(dataUrl)
      const base64 = dataUrl.includes(',') ? dataUrl.split(',').pop() || '' : dataUrl
      setImageBase64(base64)
      setResult(null)
      setError(null)
    }
    reader.readAsDataURL(file)
  }

  const handleAnalyze = async () => {
    if (!imageBase64) return
    setScanning(true)
    setError(null)
    setResult(null)
    try {
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType, language: lang }),
      })
      const data = await res.json().catch(() => null)

      // Non-plant / object / person photo: show a friendly amber card, never a disease.
      if (data && data.ok === false && data.category && data.category !== 'plant' && data.category !== 'unclear') {
        const scan: ScanResult = {
          isPlant: false,
          status: 'INVALID_IMAGE',
          message_te: data.message_te || data.message,
          message_en: data.message_en || data.message,
          seen_te: data.seen_te,
        }
        setResult(scan)
        return
      }

      if (!res.ok || !data?.ok) {
        setError(data?.message || 'Leaf diagnosis service failed. Please retry.')
        return
      }

      const formatMedicine = (m: MedicineRow | null | undefined) => {
        if (!m) return data.medicine_message || MEDICINE_FALLBACK_TEXT
        const lines = [
          m.active_ingredient ? `చురుకైన పదార్థం: ${m.active_ingredient}` : null,
          m.formulation ? `తయారీ: ${m.formulation}` : null,
          m.dose_per_acre ? `మోతాదు (ఎకరానికి): ${m.dose_per_acre}` : null,
          m.water_per_acre ? `నీరు (ఎకరానికి): ${m.water_per_acre}` : null,
          m.max_sprays ? `గరిష్ట స్ప్రేలు: ${m.max_sprays}` : null,
          m.days_before_harvest ? `కోతకు ముందు రోజులు: ${m.days_before_harvest}` : null,
          m.safety_te ? `భద్రత: ${m.safety_te}` : null,
        ].filter(Boolean)
        return lines.length ? lines.join('\n') : (data.medicine_message || MEDICINE_FALLBACK_TEXT)
      }

      const scan: ScanResult = {
        isPlant: true,
        status: data.status === 'healthy' ? 'HEALTHY' : 'DISEASED',
        message_te: data.message_te,
        message_en: data.message_en,
        crop: data.crop_te || 'Crop',
        crop_key: data.crop_key,
        disease: data.status === 'healthy' ? 'Healthy' : (data.disease_te || 'Unknown'),
        disease_key: data.disease_key,
        confidence: data.confidence,
        cause_te: data.symptoms_te,
        treatment_te: formatMedicine(data.medicine),
        advice_te: data.advice_te,
        medicine: data.medicine,
        medicine_message: data.medicine_message,
        symptoms_te: data.symptoms_te,
        seen_te: data.seen_te,
      }
      setResult(scan)

      // Save to recent scans ONLY when ok:true.
      if (imageDataUrl) {
        const item: HistoryItem = {
          id: `${Date.now()}`,
          crop: scan.crop || 'Crop',
          disease: scan.disease || (scan.status === 'HEALTHY' ? 'Healthy' : 'Unknown'),
          status: scan.status,
          confidence: scan.confidence === 'high' ? 90 : scan.confidence === 'medium' ? 60 : 30,
          imageDataUrl,
          createdAt: new Date().toISOString(),
        }
        setHistory((prev) => {
          const next = [item, ...prev].slice(0, 5)
          try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
          } catch {
            // ignore
          }
          return next
        })
      }
    } catch (e) {
      setError('Leaf diagnosis failed. Please retry.')
    } finally {
      setScanning(false)
    }
  }

  const handleRetake = () => {
    setImageDataUrl(null)
    setImageBase64(null)
    setResult(null)
    setError(null)
  }

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      window.speechSynthesis.speak(utter)
    } catch {
      // ignore
    }
  }

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  const severityColor = (sev?: string) => {
    switch (sev) {
      case 'Severe':
        return 'bg-red-100 text-red-700'
      case 'Moderate':
        return 'bg-amber-100 text-amber-700'
      case 'Low':
        return 'bg-yellow-100 text-yellow-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-gray-900">
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3 max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="text-sm font-extrabold text-gray-900">AI Crop Doctor</p>
            <p className="text-[10px] text-gray-500">పంట వైద్యుడు</p>
          </div>
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
            className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
          >
            {lang === 'te' ? 'EN' : 'TE'}
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        {!imageDataUrl && (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 space-y-3">
            <p className="text-sm font-bold text-gray-900 text-center">
              {t('ఆకు ఫోటోను తీయండి లేదా ఎంచుకోండి', 'Take or choose a leaf photo')}
            </p>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="w-full h-14 rounded-2xl bg-[#16A34A] text-white font-bold inline-flex items-center justify-center gap-2 shadow"
            >
              <Camera className="h-5 w-5" />
              📷 {t('కెమెరాతో ఫోటో తీయండి', 'Take Photo')}
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="w-full h-14 rounded-2xl bg-white text-gray-900 font-bold inline-flex items-center justify-center gap-2 border border-gray-200"
            >
              <ImageIcon className="h-5 w-5" />
              🖼️ {t('గ్యాలరీ నుండి ఎంచుకోండి', 'Upload from Gallery')}
            </button>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0] || null)}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0] || null)}
            />
          </div>
        )}

        {imageDataUrl && (
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-4">
            <img
              src={imageDataUrl}
              alt="preview"
              className="w-full max-h-72 object-contain rounded-xl bg-gray-50"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleRetake}
                className="flex-1 h-12 rounded-full border border-gray-200 bg-white text-gray-700 font-bold inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                {t('మళ్లీ తీయండి', 'Retake')}
              </button>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={scanning}
                className="flex-1 h-12 rounded-full bg-[#16A34A] text-white font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Search className="h-4 w-4" />
                🔍 {t('స్కాన్ చేయండి', 'Analyze Leaf')}
              </button>
            </div>
          </div>
        )}

        {scanning && (
          <div className="rounded-2xl bg-white p-8 shadow-sm border border-gray-100 flex flex-col items-center gap-4">
            <div className="relative h-16 w-16">
              <span className="absolute inset-0 rounded-full border-4 border-emerald-100" />
              <span className="absolute inset-0 rounded-full border-4 border-[#16A34A] border-t-transparent animate-spin" />
            </div>
            <p className="text-sm font-bold text-gray-700">
              {t('స్కాన్ చేస్తోంది...', 'Scanning leaf...')}
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {result && !scanning && (
          <>
            {result.isPlant === false ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 space-y-3">
                <div className="flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="h-5 w-5" />
                  <p className="font-bold">{t('ఇది పంట ఆకు ఫోటో కాదు', 'Not a crop leaf photo')}</p>
                </div>
                <p className="text-sm text-amber-800">
                  {lang === 'te' ? result.message_te : result.message_en}
                </p>
                <button
                  type="button"
                  onClick={handleRetake}
                  className="w-full h-11 rounded-full bg-amber-600 text-white font-bold"
                >
                  {t('ఆకు ఫోటోతో మళ్లీ ప్రయత్నించండి', 'Try Again with Leaf Photo')}
                </button>
              </div>
            ) : result.status === 'HEALTHY' ? (
              <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-3">
                <div className="flex items-center gap-2 text-[#16A34A]">
                  <CheckCircle2 className="h-6 w-6" />
                  <p className="font-extrabold text-lg">{t('ఆరోగ్యకరమైన పంట', 'Healthy Crop')}</p>
                </div>
                <p className="text-sm text-gray-700">
                  {t('పంట', 'Crop')}: <span className="font-bold">{result.crop}</span>
                </p>
                <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
                  {t(
                    'నివారణ: ప్రతి 7 రోజులకు ఆకులను తనిఖీ చేయండి, సరైన నీరు & ఎరువులు వాడండి.',
                    'Preventive care: inspect leaves every 7 days, use proper water and nutrients.',
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speak(
                      lang === 'te'
                        ? `${result.crop} ఆరోగ్యకరంగా ఉంది.`
                        : `${result.crop} is healthy.`,
                    )
                  }
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#16A34A]"
                >
                  <Volume2 className="h-4 w-4" />
                  🔊 {t('వినండి', 'Listen')}
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500">{t('పంట', 'Crop')}</p>
                    <p className="text-lg font-extrabold text-gray-900">{result.crop}</p>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${severityColor(result.severity)}`}>
                    {result.severity}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-gray-500">{t('వ్యాధి', 'Disease')}</p>
                  <p className="font-bold text-red-600">{result.disease}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {t('నమ్మకం', 'Confidence')}: {result.confidence}
                  </p>
                </div>

                <Section title={t('లక్షణాలు', 'Symptoms')} text={result.symptoms_te || result.cause_te} />
                <Section title={t('మందు & మోతాదు', 'Medicine & Dosage')} text={result.treatment_te} />
                <Section title={t('సురక్షిత సలహా', 'Safe Advice')} text={result.advice_te} />

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      speak(
                        [
                          result.crop,
                          result.disease,
                          result.symptoms_te,
                          result.treatment_te,
                          result.advice_te,
                        ]
                          .filter(Boolean)
                          .join('. '),
                      )
                    }
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#16A34A]"
                  >
                    <Volume2 className="h-4 w-4" />
                    🔊 {t('వినండి', 'Listen')}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/products')}
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#2563EB]"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {t('ఇన్పుట్ స్టోర్', 'Input Store')}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/mandi')}
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#2563EB]"
                  >
                    <TrendingUp className="h-4 w-4" />
                    {t('మండి ధరలు', 'Mandi Rates')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {history.length > 0 && (
          <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-3">
            <p className="text-sm font-bold text-gray-900">{t('ఇటీవలి స్కాన్లు', 'Recent Scans')}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {history.map((h) => (
                <div key={h.id} className="rounded-xl border border-gray-100 overflow-hidden">
                  <img src={h.imageDataUrl} alt={h.crop} className="w-full h-24 object-cover bg-gray-50" />
                  <div className="p-2">
                    <p className="text-xs font-bold text-gray-900 truncate">{h.crop}</p>
                    <p className="text-[10px] text-gray-500 truncate">{h.disease}</p>
                    <p className="text-[10px] text-gray-400">{h.confidence}%</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function Section({ title, text }: { title: string; text?: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-bold text-gray-700">{title}</p>
      <p className="text-sm text-gray-600 whitespace-pre-line">{text || '-'}</p>
    </div>
  )
}