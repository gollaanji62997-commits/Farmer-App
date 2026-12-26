'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Scan,
  CheckCircle,
  X,
  Camera,
  Loader2,
  ShoppingBag,
  Leaf,
  AlertTriangle,
  Volume2,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState, useCallback, useEffect, useRef } from 'react'
import { type LanguageCode } from '@/lib/translations'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

interface ScanRecord {
  id: string
  imageBase64: string
  mimeType: string
  language: LanguageCode
  selectedCrop: string
  scannedAt: string
  is_valid_crop: boolean
  confidence: number
  crop_te: string
  crop_en: string
  severity_te: string
  disease_te: string
  disease_scientific: string
  root_cause_te: string
  recommended_pesticide_te: string
  dosage_per_liter: string
  spray_timing_te: string
  immediate_steps_te: readonly string[]
  prevention_te: string
}

interface DiagnosisResult {
  is_valid_crop: boolean
  confidence: number
  crop_te: string
  crop_en: string
  severity_te: string
  disease_te: string
  disease_scientific: string
  root_cause_te: string
  recommended_pesticide_te: string
  dosage_per_liter: string
  spray_timing_te: string
  immediate_steps_te: readonly string[]
  prevention_te: string
}

const STORAGE_KEY = 'ff_crop_scans_v3'

function normalizeScan(raw: unknown): ScanRecord {
  const s = raw as Partial<ScanRecord>
  const steps: readonly string[] =
    Array.isArray(s.immediate_steps_te) && s.immediate_steps_te.every((v: unknown): v is string => typeof v === 'string')
      ? s.immediate_steps_te
      : []
  return {
    id: s.id ?? '',
    imageBase64: s.imageBase64 ?? '',
    mimeType: s.mimeType ?? 'image/jpeg',
    language: s.language === 'te' || s.language === 'en' ? s.language : 'en',
    selectedCrop: s.selectedCrop ?? '',
    scannedAt: s.scannedAt ?? new Date().toISOString(),
    is_valid_crop: Boolean(s.is_valid_crop),
    confidence: typeof s.confidence === 'number' ? Math.max(0, Math.min(100, s.confidence)) : 0,
    crop_te: String(s.crop_te ?? ''),
    crop_en: String(s.crop_en ?? ''),
    severity_te: String(s.severity_te ?? ''),
    disease_te: String(s.disease_te ?? ''),
    disease_scientific: String(s.disease_scientific ?? ''),
    root_cause_te: String(s.root_cause_te ?? ''),
    recommended_pesticide_te: String(s.recommended_pesticide_te ?? ''),
    dosage_per_liter: String(s.dosage_per_liter ?? ''),
    spray_timing_te: String(s.spray_timing_te ?? ''),
    immediate_steps_te: steps,
    prevention_te: String(s.prevention_te ?? ''),
  }
}

function scansFromStorage(): ScanRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map(normalizeScan)
  } catch {
    return []
  }
}

function scansToStorage(scans: ScanRecord[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scans))
  } catch {
    // ignore quota errors
  }
}

async function loadRecentScans(): Promise<ScanRecord[]> {
  if (!isSupabaseConfigured) return scansFromStorage()
  try {
    const { data, error } = await supabase.from('crop_scans').select('*').order('scanned_at', { ascending: false }).limit(8)
    if (error || !Array.isArray(data)) return scansFromStorage()
    return data.map((row) => normalizeScan({
      id: String(row.id ?? ''),
      imageBase64: String(row.image_base64 ?? ''),
      mimeType: String(row.mime_type ?? 'image/jpeg'),
      language: row.language === 'te' || row.language === 'en' ? row.language : 'en',
      selectedCrop: String(row.selected_crop ?? ''),
      scannedAt: String(row.scanned_at ?? new Date().toISOString()),
      is_valid_crop: Boolean(row.is_valid_crop),
      confidence: typeof row.confidence === 'number' ? row.confidence : 0,
      crop_te: String(row.crop_te ?? ''),
      crop_en: String(row.crop_en ?? ''),
      severity_te: String(row.severity_te ?? ''),
      disease_te: String(row.disease_te ?? ''),
      disease_scientific: String(row.disease_scientific ?? ''),
      root_cause_te: String(row.root_cause_te ?? ''),
      recommended_pesticide_te: String(row.recommended_pesticide_te ?? ''),
      dosage_per_liter: String(row.dosage_per_liter ?? ''),
      spray_timing_te: String(row.spray_timing_te ?? ''),
      immediate_steps_te: Array.isArray(row.immediate_steps_te) && row.immediate_steps_te.every((v: unknown): v is string => typeof v === 'string') ? row.immediate_steps_te : [],
      prevention_te: String(row.prevention_te ?? ''),
    }))
  } catch {
    return scansFromStorage()
  }
}

async function appendNewScan(
  result: DiagnosisResult,
  imageBase64: string,
  mimeType: string,
  language: LanguageCode,
  selectedCrop: string,
): Promise<ScanRecord[]> {
  const record = normalizeScan({
    id: crypto.randomUUID ? crypto.randomUUID() : `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    imageBase64,
    mimeType,
    language,
    selectedCrop,
    scannedAt: new Date().toISOString(),
    is_valid_crop: result.is_valid_crop,
    confidence: result.confidence,
    crop_te: result.crop_te,
    crop_en: result.crop_en,
    severity_te: result.severity_te,
    disease_te: result.disease_te,
    disease_scientific: result.disease_scientific,
    root_cause_te: result.root_cause_te,
    recommended_pesticide_te: result.recommended_pesticide_te,
    dosage_per_liter: result.dosage_per_liter,
    spray_timing_te: result.spray_timing_te,
    immediate_steps_te: result.immediate_steps_te,
    prevention_te: result.prevention_te,
  })

  const baseBackup = scansFromStorage()
  const merged = [record, ...baseBackup]
  const limited = merged.slice(0, 12)
  scansToStorage(limited)

  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase.from('crop_scans').insert([{
        image_base64: imageBase64,
        mime_type: mimeType,
        language,
        selected_crop: selectedCrop,
        scanned_at: new Date().toISOString(),
        is_valid_crop: result.is_valid_crop,
        confidence: result.confidence,
        crop_te: result.crop_te,
        crop_en: result.crop_en,
        severity_te: result.severity_te,
        disease_te: result.disease_te,
        disease_scientific: result.disease_scientific,
        root_cause_te: result.root_cause_te,
        recommended_pesticide_te: result.recommended_pesticide_te,
        dosage_per_liter: result.dosage_per_liter,
        spray_timing_te: result.spray_timing_te,
        immediate_steps_te: result.immediate_steps_te,
        prevention_te: result.prevention_te,
      }])
      if (error) {
        console.warn('crop_scans insert failed, keeping localStorage only', error)
      }
    } catch (err) {
      console.warn('crop_scans insert threw, keeping localStorage only', err)
    }
  }

  return limited
}

export default function LeafDiseaseDiagnostic() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>('te')
  const [selectedCrop, setSelectedCrop] = useState('Auto-Detect')
  const [selectedImageMime, setSelectedImageMime] = useState<string>('image/jpeg')
  const [recentScans, setRecentScans] = useState<ScanRecord[]>([])
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const mountedRef = useRef(true)
  const previewBase64Ref = useRef<string | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      const stream = streamRef.current
      if (stream) stream.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [])

  useEffect(() => {
    setRecentScansFromStorage()
  }, [])

  const setRecentScansFromStorage = useCallback(async () => {
    const scans = await loadRecentScans()
    if (mountedRef.current) setRecentScans(scans)
  }, [])

  const resetImage = useCallback(() => {
    const stream = streamRef.current
    if (stream) stream.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    if (preview) {
      URL.revokeObjectURL(preview)
    }
    setPreview(null)
    setFile(null)
    setDiagnosis(null)
    setError(null)
    setOpenHistoryId(null)
  }, [preview])

  const setSelectedImage = useCallback((selected: File) => {
    setFile(selected)
    setDiagnosis(null)
    setError(null)
    setOpenHistoryId(null)
    if (preview) {
      URL.revokeObjectURL(preview)
    }
    setPreview(URL.createObjectURL(selected))
  }, [preview])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    e.target.value = ''
    if (!selected) return
    if (!selected.type.startsWith('image/')) {
      setError('Please select a valid image file.')
      return
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError('Image is too large. Please choose an image under 10 MB.')
      return
    }
    if (selected.size === 0) {
      setError('Selected file is empty.')
      return
    }
    const stream = streamRef.current
    if (stream) stream.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setSelectedImage(selected)
  }, [setSelectedImage])

  const speakDiagnosis = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const synth = window.speechSynthesis
    const clean = String(text).trim()
    if (!clean) return
    synth.cancel()
    const utterance = new SpeechSynthesisUtterance(clean)
    utterance.lang = 'te-IN'
    const voices = synth.getVoices()
    const chosen = voices.find((v) => v.lang?.toLowerCase().startsWith('te-in'))
    if (chosen) utterance.voice = chosen
    synth.speak(utterance)
  }, [])

  const startReadAloud = useCallback(() => {
    if (!diagnosis) return
    if (diagnosis.is_valid_crop) {
      const crop = selectedLanguage === 'te' ? diagnosis.crop_te : diagnosis.crop_en
      const disease = selectedLanguage === 'te' ? diagnosis.disease_te : diagnosis.disease_scientific
      const cause = diagnosis.root_cause_te
      const prevention = diagnosis.prevention_te
      const parts = [`పంట: ${crop || '—'}.`]
      if (disease) parts.push(`తెగులు: ${disease}.`)
      if (typeof diagnosis.confidence === 'number') parts.push(`నమ్మకం: ${diagnosis.confidence} శాతం.`)
      if (cause) parts.push(cause)
      if (prevention) parts.push(prevention)
      speakDiagnosis(parts.join(' '))
    } else {
      speakDiagnosis(diagnosis.root_cause_te || 'ఇది పంట ఆకు కాదు.')
    }
  }, [diagnosis, selectedLanguage, speakDiagnosis])

  const analyzeLeaf = useCallback(async () => {
    if (!file) return
    setIsAnalyzing(true)
    setError(null)
    setDiagnosis(null)
    setOpenHistoryId(null)
    const base64 = await compressImageToBase64(file)
    previewBase64Ref.current = base64
    if (file.type) setSelectedImageMime(file.type)
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 25000)
      try {
        const res = await fetch('/api/crop-doctor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType: selectedImageMime,
            language: selectedLanguage,
            cropHint: selectedCrop,
          }),
          signal: controller.signal,
        })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.success) {
          setError(String(data?.error || data?.message || 'సేవ అందుబాటులో లేదు. దయచేసి మళ్లీ ప్రయత్నించండి.'))
          return
        }
        const result = data as DiagnosisResult
        setDiagnosis(result)

        const valid = await appendNewScan(result, base64, selectedImageMime, selectedLanguage, selectedCrop)
        if (mountedRef.current) setRecentScans(valid)
      } finally {
        clearTimeout(timeoutId)
      }
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') {
        setError('Request timed out. Please try again.')
      } else {
        setError((err as { message?: string })?.message || 'Something went wrong.')
      }
    } finally {
      if (mountedRef.current) setIsAnalyzing(false)
    }
  }, [file, selectedImageMime, selectedLanguage, selectedCrop])

  const captureAndDiagnose = useCallback(async () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) {
      setError('The camera is not ready yet. Wait a moment and try again.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext('2d')
    if (!context) {
      setError('Could not capture the photo. Upload from Gallery instead.')
      return
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((value) => resolve(value), 'image/jpeg', 0.92))
    if (!blob) {
      setError('Could not capture the photo. Upload from Gallery instead.')
      return
    }
    const captured = new File([blob], `leaf-${Date.now()}.jpg`, { type: 'image/jpeg' })
    setSelectedImageMime('image/jpeg')
    const stream = streamRef.current
    if (stream) stream.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setSelectedImage(captured)
    await analyzeLeaf()
  }, [analyzeLeaf, setSelectedImage])

  useEffect(() => {
    if (!openHistoryId) return
    const scan = recentScans.find((s) => s.id === openHistoryId)
    if (!scan) return
    setDiagnosis({
      is_valid_crop: scan.is_valid_crop,
      confidence: scan.confidence,
      crop_te: scan.crop_te,
      crop_en: scan.crop_en,
      severity_te: scan.severity_te,
      disease_te: scan.disease_te,
      disease_scientific: scan.disease_scientific,
      root_cause_te: scan.root_cause_te,
      recommended_pesticide_te: scan.recommended_pesticide_te,
      dosage_per_liter: scan.dosage_per_liter,
      spray_timing_te: scan.spray_timing_te,
      immediate_steps_te: scan.immediate_steps_te,
      prevention_te: scan.prevention_te,
    })
    const lang = scan.language === 'te' ? 'te' : 'en'
    setSelectedLanguage(lang)
  }, [openHistoryId, recentScans])

  const isCropLeaf = diagnosis?.is_valid_crop === true
  const isInvalidCrop = diagnosis?.is_valid_crop === false
  const langIsTe = selectedLanguage === 'te'

  return (
    <Card className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="h-1.5 bg-gradient-to-r from-emerald-400 to-emerald-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Link href="/" className="inline-flex items-center rounded-xl text-gray-600 hover:bg-gray-100 transition-colors">
            <Scan className="mr-1 h-4 w-4" />
          </Link>
          <div>
            <CardTitle className="text-lg font-bold text-gray-900">AI Crop Doctor</CardTitle>
            <p className="text-xs text-gray-500">పంట వైద్యుడు — ఆకు ఫోటో తీసి స్కాన్ చేయండి</p>
          </div>
          <div className="ml-auto flex rounded-xl border border-gray-200 bg-gray-50 p-0.5">
            <button
              type="button"
              onClick={() => setSelectedLanguage('en')}
              className={`rounded-lg text-xs font-semibold transition-colors ${selectedLanguage === 'en' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setSelectedLanguage('te')}
              className={`rounded-lg text-xs font-semibold transition-colors ${selectedLanguage === 'te' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              TE
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div id="scan-error-card" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <p className="font-semibold">లోపం / Error</p>
            <p id="scan-error-text" className="mt-0.5 break-words">{error}</p>
          </div>
        )}

        <div className="rounded-xl border-2 border-dashed border-gray-200 bg-[#F7FAF7] p-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Camera className="h-6 w-6" />
          </div>
          <p className="mt-2 text-sm font-semibold text-gray-800">ఒక ఆకుపై కెమెరా చూపించండి</p>
          <p className="mt-0.5 text-xs text-gray-500">ఫ్రెయిమ్ నింపండి, వెలుగు పెరిగించండి, స్థిరంగా ఉంచండి.</p>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="sr-only"
              id="crop-camera-input"
              disabled={isAnalyzing || !!file}
            />
            <label htmlFor="crop-camera-input" className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed flex-1">
              <Camera className="h-4 w-4" />
              కెమెరా
            </label>

            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
              id="crop-gallery-input"
              disabled={isAnalyzing || !!file}
            />
            <label htmlFor="crop-gallery-input" className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2 text-sm font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed flex-1">
              <Camera className="h-4 w-4" />
              గ్యాలరీ
            </label>
          </div>

          {file && (
            <p className="mt-3 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                <CheckCircle className="h-3.5 w-3.5" />
                {file.name}
              </span>
              {' · '}
              {fmtSize(file.size || 0)}
              {' · '}
              {new Date().toLocaleString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>

        {preview && (
          <div className="relative overflow-hidden rounded-xl border border-gray-100 shadow-sm">
            <Image src={preview} alt="Leaf photo preview" className="h-48 w-full object-cover" width={1024} height={576} />
            <button type="button" onClick={resetImage} className="absolute right-2 top-2 flex items-center gap-1 rounded-lg border border-gray-100 bg-white/90 px-2 py-1 text-xs font-medium text-gray-600 shadow backdrop-blur-sm transition-colors hover:bg-white">
              <X className="h-3.5 w-3.5" />
              తొలగించు
            </button>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-600">పంట ఎంచుకోండి</p>
          <div className="flex flex-wrap gap-2">
            {(['Auto-Detect', 'శనగ', 'టమాటా', 'మిర్చి', 'వరి', 'పత్తి'] as const).map((crop) => (
              <button
                key={crop}
                type="button"
                onClick={() => setSelectedCrop(crop)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${selectedCrop === crop ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {crop}
              </button>
            ))}
          </div>
        </div>

        <Button className="w-full rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-200/40 hover:bg-emerald-700" onClick={analyzeLeaf} disabled={!file || isAnalyzing}>
          {isAnalyzing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              విశ్లేషిస్తోంది...
            </>
          ) : (
            <>
              <Scan className="mr-2 h-4 w-4" />
              స్కాన్ చేయండి
            </>
          )}
        </Button>

        {isAnalyzing && (
          <p className="text-center text-xs text-gray-500">స్కాన్ పూర్తి కావడానికి కొద్ది సేపు వెలికితీస్తూ ఉండండి.</p>
        )}

        {diagnosis && (
          <div className="space-y-4">
            {isInvalidCrop && (
              <div id="invalid-crop-card" className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                  <AlertTriangle className="h-4 w-4" />
                  పంట లేదా ఆకు ఫోటో కాదు
                </div>
                <p className="mt-2 text-sm text-amber-700">ఇది పంట లేదా ఆకు ఫోటో కాదు. దయచేసి వ్యాధి సోకిన ఆకు లేదా చెట్టు ఫోటోను స్పష్టంగా తీయండి.</p>
                <Button type="button" onClick={resetImage} className="mt-3 rounded-xl bg-amber-600 text-white hover:bg-amber-700">
                  మళ్లీ తీయండి
                </Button>
              </div>
            )}

            {isCropLeaf && (
              <div id="diagnosis-report-card" className="space-y-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                      {langIsTe ? diagnosis.crop_te : diagnosis.crop_en}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                      {diagnosis.confidence}% {langIsTe ? 'నమ్మకం' : 'confidence'}
                    </span>
                    <Button type="button" variant="outline" onClick={startReadAloud} className="rounded-xl">
                      <Volume2 className="mr-2 h-4 w-4" />
                      ▶ వినండి
                    </Button>
                  </div>
                  <h3 className="text-base font-bold text-gray-900">{langIsTe ? 'నిర్ధారిత తెగులు' : 'Confirmed Diagnosis'}</h3>
                  <p className="text-lg font-extrabold text-emerald-800">{langIsTe ? diagnosis.disease_te : diagnosis.disease_scientific}</p>
                  <p className="text-xs text-gray-600">{langIsTe ? 'తీవ్రత' : 'Severity'}: {langIsTe ? diagnosis.severity_te : diagnosis.severity_te}</p>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-[#F4F9F4] p-4">
                    <h4 className="text-sm font-bold text-emerald-800">{langIsTe ? 'కారణం & జాగ్రత్తలు' : 'Root cause & prevention'}</h4>
                    {diagnosis.root_cause_te && (
                      <div>
                        <p className="text-xs font-semibold text-gray-600">{langIsTe ? 'కారణం' : 'Root cause'}</p>
                        <p className="text-sm text-gray-700">{diagnosis.root_cause_te}</p>
                      </div>
                    )}
                    {diagnosis.prevention_te && (
                      <div>
                        <p className="text-xs font-semibold text-gray-600">{langIsTe ? 'జాగ్రత్తలు' : 'Prevention'}</p>
                        <p className="text-sm text-gray-700">{diagnosis.prevention_te}</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-[#F4F9F4] p-4">
                    <h4 className="text-sm font-bold text-emerald-800">{langIsTe ? 'మందు & స్ప్రే' : 'Medicine & spray'}</h4>
                    <div className="space-y-3 text-sm text-gray-700">
                      <div>
                        <p className="text-xs font-semibold text-gray-600">{langIsTe ? 'మందు' : 'Recommended pesticide'}</p>
                        <p className="text-gray-900">{diagnosis.recommended_pesticide_te}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-600">{langIsTe ? 'ప్రతి లీటరుకు మరియు ప్రతి ఎకరానికి డోసేజ్' : 'Dosage per litre and per acre'}</p>
                        <p className="text-gray-900">{diagnosis.dosage_per_liter}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-600">{langIsTe ? 'స్ప్రే సమయం' : 'Spray timing'}</p>
                        <p className="text-gray-900">{diagnosis.spray_timing_te}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-600">{langIsTe ? 'తక్షణమే చేయాల్సినవి' : 'Immediate steps'}</p>
                        {diagnosis.immediate_steps_te.length > 0 ? (
                          <ul className="list-disc list-inside text-gray-900">
                            {diagnosis.immediate_steps_te.map((step, index) => (
                              <li key={index}>{step}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-gray-500">-</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Button type="button" variant="outline" className="rounded-xl" onClick={startReadAloud}>
                    <Volume2 className="mr-2 h-4 w-4" />
                    వినండి
                  </Button>

                  <Button type="button" className="rounded-xl" onClick={() => window.location.href = '/input-store'}>
                    <ShoppingBag className="mr-2 h-4 w-4" />
                    మందు కొనండి
                  </Button>

                  <Button type="button" variant="outline" className="rounded-xl" onClick={() => window.location.href = '/mandi-rates'}>
                    <Leaf className="mr-2 h-4 w-4" />
                    మండి ధరలు
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {recentScans.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-gray-600">ఇటీవలి స్కాన్లు</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {recentScans.map((scan) => (
                <button
                  key={scan.id}
                  type="button"
                  onClick={() => setOpenHistoryId(scan.id)}
                  className={`group rounded-xl border overflow-hidden text-left transition-colors ${openHistoryId === scan.id ? 'border-emerald-600 ring-2 ring-emerald-600 ring-offset-2' : 'border-gray-100 hover:border-gray-300'}`}
                >
                  <div className="aspect-[4/3] bg-gray-50">
                    {scan.imageBase64 ? (
                      <Image
                        src={`data:${scan.mimeType};base64,${scan.imageBase64}`}
                        alt="scan preview"
                        className="h-full w-full object-cover"
                        width={400}
                        height={300}
                      />
                    ) : (
                      <div className="h-full w-full bg-gray-100" />
                    )}
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-bold text-gray-900 truncate">{langIsTe ? scan.crop_te : scan.crop_en}</p>
                    <p className="text-[10px] text-gray-500 truncate">{langIsTe ? scan.disease_te : scan.disease_scientific}</p>
                    <p className="text-[10px] text-emerald-700 font-medium mt-1">{scan.confidence}% · {langIsTe ? scan.severity_te : scan.severity_te}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2 pr-12 pb-6">
          <Link href="/" className="inline-flex items-center w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100">
            <Scan className="mr-2 h-4 w-4" />
            ← కొత్త స్కాన్
          </Link>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="flex-1 min-w-[140px] rounded-xl" onClick={() => window.location.href = '/mandi-rates'}>
              <Leaf className="mr-2 h-4 w-4" />
              మండి ధరలు
            </Button>
            <Button type="button" className="flex-1 min-w-[140px] rounded-xl" onClick={() => window.location.href = '/input-store'}>
              <ShoppingBag className="mr-2 h-4 w-4" />
              మందు కొనండి
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

const fmtSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}


const compressImageToBase64 = (file: File): Promise<string> =>
  new Promise<string>((resolve: (value: string | PromiseLike<string>) => void, reject: (reason?: unknown) => void) => {
    const img = new window.Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const max = 1024
      let { width, height } = img
      if (width > max || height > max) {
        const scale = Math.min(max / width, max / height)
        width = Math.round(width * scale)
        height = Math.round(height * scale)
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Canvas not supported'))
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      resolve(canvas.toDataURL('image/jpeg', 0.85).replace(/^data:image\/\w+;base64,/, ''))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }
    img.src = url
  })