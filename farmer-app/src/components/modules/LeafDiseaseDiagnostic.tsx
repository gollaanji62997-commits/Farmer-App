'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Scan,
  CheckCircle,
  Upload,
  X,
  Leaf,
  AlertTriangle,
  Volume2,
  VolumeX,
  Camera,
  CameraOff,
  Loader2,
  ShoppingBag,
  Sparkles,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useCallback, useEffect, useRef } from 'react'
import { useLanguageStore, getSavedLanguage } from '@/stores/useLanguageStore'
import { LANGUAGES, type LanguageCode } from '@/lib/translations'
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
  immediate_steps_te: string
  prevention_te: string
}

interface CropDoctorResult {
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
  immediate_steps_te: string
  prevention_te: string
}

type DiagnosisResult = CropDoctorResult

function buildSpokenSummary(d: DiagnosisResult, lang: LanguageCode): string {
  if (d.is_valid_crop) {
    const parts = []
    const crop = lang === 'te' ? d.crop_te : d.crop_en
    const disease = lang === 'te' ? d.disease_te : d.disease_scientific
    const cause = d.root_cause_te
    const prevention = d.prevention_te
    if (crop) parts.push(lang === 'te' ? `పంట: ${crop}.` : `Crop: ${crop}.`)
    if (disease) parts.push(lang === 'te' ? `తెగులు: ${disease}.` : `Disease: ${disease}.`)
    if (typeof d.confidence === 'number') parts.push(lang === 'te' ? `నమ్మకం: ${d.confidence} శాతం.` : `Confidence: ${d.confidence} percent.`)
    if (cause) parts.push(cause)
    if (prevention) parts.push(prevention)
    return parts.join(' ')
  }
  if (lang === 'te') return d.root_cause_te || d.disease_te || 'ఇది పంట ఆకు కాదు.'
  return d.crop_en || d.disease_scientific || 'This is not a plant leaf.'
}

const VOICE_LOCALE: Record<LanguageCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  mr: 'mr-IN',
  te: 'te-IN',
  gu: 'gu-IN',
  or: 'or-IN',
  pa: 'pa-IN',
  bn: 'bn-IN',
  ta: 'ta-IN',
}

const STORAGE_KEY = 'ff_crop_scans_v2'

function recentScansFromStorage(): ScanRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ScanRecord[]
    if (!Array.isArray(parsed)) return []
    return parsed.map(normalizeScan)
  } catch {
    return []
  }
}

function saveRecentScansToStorage(scans: ScanRecord[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scans))
  } catch {
    // ignore quota errors silently
  }
}

function normalizeScan(raw: unknown): ScanRecord {
  const s = raw as Partial<ScanRecord>
  return {
    id: s.id ?? '',
    imageBase64: s.imageBase64 ?? '',
    mimeType: s.mimeType ?? 'image/jpeg',
    language: (s.language === 'te' || s.language === 'en') ? s.language : 'en',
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
    immediate_steps_te: String(s.immediate_steps_te ?? ''),
    prevention_te: String(s.prevention_te ?? ''),
  }
}

async function loadRecentScans(): Promise<ScanRecord[]> {
  if (!isSupabaseConfigured) return recentScansFromStorage()
  try {
    const { data, error } = await supabase
      .from('crop_scans')
      .select('*')
      .order('scanned_at', { ascending: false })
      .limit(6)
    if (error || !Array.isArray(data)) return recentScansFromStorage()
    return data.map(normalizeFromSupabaseRow)
  } catch {
    return recentScansFromStorage()
  }
}

function normalizeFromSupabaseRow(row: unknown): ScanRecord {
  const r = row as Record<string, unknown>
  return {
    id: String(r.id ?? ''),
    imageBase64: String(r.image_base64 ?? ''),
    mimeType: String(r.mime_type ?? 'image/jpeg'),
    language: (r.language === 'te' || r.language === 'en') ? r.language : 'en',
    selectedCrop: String(r.selected_crop ?? ''),
    scannedAt: String(r.scanned_at ?? new Date().toISOString()),
    is_valid_crop: Boolean(r.is_valid_crop),
    confidence: typeof r.confidence === 'number' ? r.confidence : 0,
    crop_te: String(r.crop_te ?? ''),
    crop_en: String(r.crop_en ?? ''),
    severity_te: String(r.severity_te ?? ''),
    disease_te: String(r.disease_te ?? ''),
    disease_scientific: String(r.disease_scientific ?? ''),
    root_cause_te: String(r.root_cause_te ?? ''),
    recommended_pesticide_te: String(r.recommended_pesticide_te ?? ''),
    dosage_per_liter: String(r.dosage_per_liter ?? ''),
    spray_timing_te: String(r.spray_timing_te ?? ''),
    immediate_steps_te: String(r.immediate_steps_te ?? ''),
    prevention_te: String(r.prevention_te ?? ''),
  }
}

async function saveScanToBackend(
  result: CropDoctorResult,
  imageBase64: string,
  mimeType: string,
  language: LanguageCode,
  selectedCrop: string,
): Promise<boolean> {
  if (!isSupabaseConfigured) return false
  const scan = {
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
  }
  try {
    const { error } = await supabase.from('crop_scans').insert([scan])
    if (error) {
      console.warn('crop_scans insert failed, falling back to localStorage', error)
      return false
    }
    return true
  } catch (err) {
    console.warn('crop_scans insert threw, falling back to localStorage', err)
    return false
  }
}

async function appendNewScan(
  result: CropDoctorResult,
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

  const backendOk = await saveScanToBackend(result, imageBase64, mimeType, language, selectedCrop)
  const local = recentScansFromStorage()
  const merged = [record, ...local]
  const limited = merged.slice(0, 12)
  saveRecentScansToStorage(limited)
  return limited
}

export default function LeafDiseaseDiagnostic() {
  const router = useRouter()
  const storeLang = useLanguageStore((s) => s.lang)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>(() => getSavedLanguage())
  const [selectedCrop, setSelectedCrop] = useState('Auto-Detect')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speechError, setSpeechError] = useState<string | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraStarting, setCameraStarting] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [recentScans, setRecentScans] = useState<ScanRecord[]>([])
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const mountedRef = useRef(true)
  const previewBase64Ref = useRef<string | null>(null)

  // Keep selected language in sync with the global store after hydration.
  useEffect(() => {
    if (storeLang) setSelectedLanguage(storeLang)
  }, [storeLang])

  const fmtSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const formattedDate = (): string =>
    new Date().toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  const isGeminiOverloadError = (status: number, message: string): boolean => {
    if (status === 429 || status === 503) return true
    const lower = message.toLowerCase()
    return lower.includes('high demand') || lower.includes('overloaded') || lower.includes('rate limit')
  }

  const stopSpeech = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis?.cancel()
    } catch {
      // no-op
    }
    setIsSpeaking(false)
  }, [])

  const speakText = useCallback((text: string, langCode: LanguageCode) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechError('Text-to-speech is not available in this browser.')
      return
    }
    const synth = window.speechSynthesis
    const clean = text.trim()
    if (!clean) {
      setSpeechError('There is no text to read aloud.')
      return
    }
    try {
      synth.cancel()
      setSpeechError(null)
      const utterance = new SpeechSynthesisUtterance(clean)
      const preferredLang = VOICE_LOCALE[langCode] || 'en-IN'
      utterance.lang = preferredLang
      const voices = synth.getVoices()
      const chosen = voices.find((v) => v.lang?.toLowerCase().startsWith(preferredLang.toLowerCase()))
      if (chosen) utterance.voice = chosen
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => {
        setIsSpeaking(false)
        setSpeechError('Speech playback was interrupted or failed.')
      }
      synth.speak(utterance)
      setIsSpeaking(true)
    } catch (err: unknown) {
      setIsSpeaking(false)
      setSpeechError((err as { message?: string })?.message || 'Speech playback failed.')
    }
  }, [])

  const startReadAloud = useCallback(() => {
    const summary = diagnosis ? buildSpokenSummary(diagnosis, selectedLanguage) : ''
    if (!summary) {
      setSpeechError('There is no advice to read aloud.')
      return
    }
    speakText(summary, selectedLanguage)
  }, [diagnosis, selectedLanguage, speakText])

  /** Stop the live preview and release the camera on every path. */
  const stopCamera = useCallback(() => {
    const stream = streamRef.current
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    if (mountedRef.current) setCameraActive(false)
  }, [])

  const startCamera = useCallback(async () => {
    setCameraError(null)
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera is not supported in this browser. Use Upload from Gallery.')
      return
    }
    setCameraStarting(true)
    try {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current = stream
      setCameraActive(true)
    } catch (err: unknown) {
      const name = (err as { name?: string })?.name || ''
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        setCameraError('Camera permission was denied. Allow camera access or upload a photo.')
      } else if (name === 'NotFoundError') {
        setCameraError('No camera was found on this device. Upload a photo instead.')
      } else {
        setCameraError('Could not start the camera. Upload a photo instead.')
      }
      stopCamera()
    } finally {
      if (mountedRef.current) setCameraStarting(false)
    }
  }, [stopCamera])

  const setSelectedImage = useCallback((selected: File) => {
    setFile(selected)
    setDiagnosis(null)
    setError(null)
    setSpeechError(null)
    setOpenHistoryId(null)
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old)
      return URL.createObjectURL(selected)
    })
  }, [])

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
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

      stopCamera()
      setSelectedImage(selected)
    },
    [setSelectedImage, stopCamera],
  )

  const resetImage = useCallback(() => {
    stopSpeech()
    stopCamera()
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old)
      return null
    })
    setFile(null)
    setDiagnosis(null)
    setError(null)
    setCameraError(null)
    setOpenHistoryId(null)
  }, [stopCamera, stopSpeech])

  const setRecentScansFromBackend = useCallback(async () => {
    const scans = await loadRecentScans()
    setRecentScans(scans)
  }, [])

  const analyzeLeaf = useCallback(
    async (overrideFile?: File) => {
      const targetFile = overrideFile ?? file
      if (!targetFile) return

      setIsAnalyzing(true)
      setError(null)
      setDiagnosis(null)
      stopSpeech()
      setOpenHistoryId(null)

      const attemptRequest = async (): Promise<{
        ok: boolean
        data?: any
        status?: number
        message?: string
      }> => {
        const base64 = await compressImageToBase64(targetFile)
        previewBase64Ref.current = base64

        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 25000)
        try {
          const res = await fetch('/api/crop-doctor', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageBase64: base64,
              mimeType: 'image/jpeg',
              language: selectedLanguage,
              crop: selectedCrop,
            }),
            signal: controller.signal,
          })

          const data = await res.json().catch(() => null)
          if (!res.ok || (!data?.success && !data?.ok)) {
            return {
              ok: false,
              status: data?.status || res.status,
              message: data?.message || 'Leaf diagnosis service failed',
            }
          }

          return { ok: true, data }
        } finally {
          clearTimeout(timeoutId)
        }
      }

      try {
        let first = await attemptRequest()

        if (!first.ok && isGeminiOverloadError(first.status ?? 0, first.message ?? '')) {
          await new Promise((resolve) => setTimeout(resolve, 1500))
          first = await attemptRequest()
        }

        if (first.ok && first.data) {
          const result = first.data as CropDoctorResult
          setDiagnosis(result)
          const summary = buildSpokenSummary(result, selectedLanguage)
          if (summary) {
            setTimeout(() => speakText(summary, selectedLanguage), 100)
          }
          const base64 = previewBase64Ref.current ?? ''
          const valid = await appendNewScan(result, base64, 'image/jpeg', selectedLanguage, selectedCrop)
          setRecentScans(valid)
        } else {
          setError(first.message || 'Leaf diagnosis service failed')
        }
      } catch (err: unknown) {
        const name = (err as { name?: string })?.name || ''
        if (name === 'AbortError') {
          setError('సమయం మించిపోయింది, మళ్ళీ ప్రయత్నించండి / Request timed out, please try again')
        } else {
          setError((err as { message?: string })?.message || 'Something went wrong.')
        }
      } finally {
        if (mountedRef.current) setIsAnalyzing(false)
      }
    },
    [file, selectedLanguage, selectedCrop, stopSpeech, speakText],
  )

  /** Grab the current video frame, stop the camera, then diagnose it. */
  const captureAndDiagnose = useCallback(async () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) {
      setCameraError('The camera is not ready yet. Wait a moment and try again.')
      return
    }

    try {
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const context = canvas.getContext('2d')
      if (!context) {
        setCameraError('Could not capture the photo. Upload from Gallery instead.')
        return
      }
      context.drawImage(video, 0, 0, canvas.width, canvas.height)

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((value) => resolve(value), 'image/jpeg', 0.92),
      )
      if (!blob) {
        setCameraError('Could not capture the photo. Upload from Gallery instead.')
        return
      }

      const captured = new File([blob], `leaf-${Date.now()}.jpg`, { type: 'image/jpeg' })
      stopCamera()
      setSelectedImage(captured)
      await analyzeLeaf(captured)
    } catch {
      setCameraError('Could not capture the photo. Upload from Gallery instead.')
    }
  }, [analyzeLeaf, setSelectedImage, stopCamera])

  // Attach the stream after the viewfinder element is on screen.
  useEffect(() => {
    if (!cameraActive) return
    const video = videoRef.current
    const stream = streamRef.current
    if (!video || !stream) return
    video.srcObject = stream
    video.play().catch(() => {
      setCameraError('Camera preview could not start. Tap the capture button or upload a photo.')
    })
  }, [cameraActive])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopSpeech()
      const stream = streamRef.current
      if (stream) stream.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [stopSpeech])

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  useEffect(() => {
    setRecentScansFromBackend()
  }, [setRecentScansFromBackend])

  const isCropLeaf = diagnosis?.is_valid_crop === true
  const isInvalidCrop = diagnosis?.is_valid_crop === false

  const langIsTe = selectedLanguage === 'te'

  const ingestHistoryDiagnosis = (scan: ScanRecord) => {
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
    setOpenHistoryId(scan.id)
    const lang = scan.language === 'te' ? 'te' : 'en'
    setSelectedLanguage(lang)
    const summary = buildSpokenSummary(scan as unknown as CropDoctorResult, scan.language)
    if (summary) {
      speakText(summary, scan.language)
    }
  }

  return (
    <Card className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="h-1.5 bg-gradient-to-r from-emerald-400 to-emerald-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-100 p-2">
            <Sparkles className="h-4 w-4 text-emerald-700" />
          </div>
          <div>
            <CardTitle className="text-lg font-bold text-gray-900">AI Crop Doctor</CardTitle>
            <p className="text-xs text-gray-500">పంట వైద్యుడు — ఆకు ఫోటో తీసి స్కాన్ చేయండి</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-600">{error}</p>}

        {/* Live camera viewfinder */}
        {cameraActive ? (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-xl border border-gray-900/10 bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="aspect-[4/3] h-auto w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative h-2/3 w-2/3 rounded-2xl border-2 border-white/70 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]">
                  <span className="absolute -left-0.5 -top-0.5 h-5 w-5 rounded-tl-lg border-l-4 border-t-4 border-emerald-400" />
                  <span className="absolute -right-0.5 -top-0.5 h-5 w-5 rounded-tr-lg border-r-4 border-t-4 border-emerald-400" />
                  <span className="absolute -bottom-0.5 -left-0.5 h-5 w-5 rounded-bl-lg border-b-4 border-l-4 border-emerald-400" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-br-lg border-b-4 border-r-4 border-emerald-400" />
                  <span className="absolute inset-x-4 top-1/2 h-0.5 animate-pulse bg-emerald-400/80" />
                </div>
              </div>
              <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] font-semibold text-white">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                లైవ్ కెమెరా / Live camera
              </span>
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                className="flex-1 rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-200/40 hover:bg-emerald-700"
                onClick={captureAndDiagnose}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    విశ్లేషిస్తోంది... / Diagnosing...
                  </>
                ) : (
                  <>
                    <Camera className="mr-2 h-4 w-4" />
                    పట్టుకో &amp; స్కాన్ / Capture &amp; Diagnose
                  </>
                )}
              </Button>
              <Button type="button" variant="outline" className="rounded-xl" onClick={stopCamera} disabled={isAnalyzing}>
                <CameraOff className="mr-2 h-4 w-4" />
                ఆపు / Stop
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border-2 border-dashed border-gray-200 bg-[#F7FAF7] p-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Camera className="h-6 w-6" />
            </div>
            <p className="mt-2 text-sm font-semibold text-gray-800">ఒక ఆకుపై కెమెరా చూపించండి / Point the camera at one leaf</p>
            <p className="mt-0.5 text-xs text-gray-500">ఫ్రెయిమ్ నింపండి, వెలుగు పెరిగించండి, స్థిరంగా ఉంచండి.</p>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button
                type="button"
                className="rounded-xl bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                onClick={startCamera}
                disabled={cameraStarting || isAnalyzing}
              >
                {cameraStarting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    కెమెరా ప్రారంభిస్తోంది... / Starting camera...
                  </>
                ) : (
                  <>
                    <Camera className="mr-2 h-4 w-4" />
                    కెమెరాతో స్కాన్ / Scan with camera
                  </>
                )}
              </Button>

              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
                id="leaf-photo-input"
                disabled={isAnalyzing}
              />
              <label
                htmlFor="leaf-photo-input"
                className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2 text-sm font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50 ${
                  isAnalyzing ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                <Upload className="h-4 w-4" />
                గ్యాలరీ నుండి ఎంచుకో / Upload from Gallery
              </label>
            </div>
            {file && (
              <p className="mt-2 text-xs text-gray-500">
                <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                  <CheckCircle className="h-3.5 w-3.5" />
                  {file.name}
                </span>
                {' · '}
                {fmtSize(file.size || 0)}
                {' · '}
                {formattedDate()}
              </p>
            )}
          </div>
        )}

        {cameraError && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">{cameraError}</p>
        )}

        {preview && (
          <div className="relative overflow-hidden rounded-xl border border-gray-100 shadow-sm">
            <img src={preview} alt="Leaf photo preview" className="h-48 w-full object-cover" />
            <button
              type="button"
              onClick={resetImage}
              className="absolute right-2 top-2 flex items-center gap-1 rounded-lg border border-gray-100 bg-white/90 px-2 py-1 text-xs font-medium text-gray-600 shadow backdrop-blur-sm transition-colors hover:bg-white"
            >
              <X className="h-3.5 w-3.5" />
              మార్చు / తొలగించు / Change · Remove
            </button>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-600">పంట ఎంచుకోండి / Select Crop</p>
          <div className="flex flex-wrap gap-2">
            {(['Auto-Detect', 'Tomato', 'Chilli', 'Onion', 'Jowar', 'Cotton', 'Paddy'] as const).map((crop) => (
              <button
                key={crop}
                type="button"
                onClick={() => setSelectedCrop(crop)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedCrop === crop ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {crop}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-600">భాష / Language</p>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  setSelectedLanguage(lang.code)
                  stopSpeech()
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedLanguage === lang.code ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {lang.nativeName}
              </button>
            ))}
          </div>
        </div>

        <Button
          className="w-full rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-200/40 hover:bg-emerald-700"
          onClick={() => analyzeLeaf()}
          disabled={!file || isAnalyzing}
        >
          {isAnalyzing ? (
            <>
              <Scan className="mr-2 h-4 w-4 animate-spin" />
              విశ్లేషిస్తోంది... / Analyzing...
            </>
          ) : (
            <>
              <Scan className="mr-2 h-4 w-4" />
              ఫోటోను విశ్లేషించు / Analyze photo
            </>
          )}
        </Button>

        {/* Result area */}
        {diagnosis && (
          <div className="space-y-4">
            {/* Voice controls at top */}
            {isCropLeaf && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={startReadAloud}
                disabled={isSpeaking}
                className="rounded-xl"
              >
                <Volume2 className="mr-2 h-4 w-4" />
                ▶ వినండి / Read Aloud
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={stopSpeech}
                disabled={!isSpeaking}
                className="rounded-xl"
              >
                <VolumeX className="mr-2 h-4 w-4" />
                ■ ఆపు / Stop
              </Button>
              {isSpeaking && <span className="text-xs text-gray-500">మౌఖికంగా చదువుతోంది... / Reading aloud…</span>}
            </div>
            )}
            {speechError && <p className="text-sm text-red-600">{speechError}</p>}

            {isCropLeaf && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* Box 1: Diagnosis */}
                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Leaf className="h-4 w-4 text-emerald-700" />
                        <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                          {langIsTe ? diagnosis.crop_te : diagnosis.crop_en}
                        </span>
                      </div>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        {diagnosis.confidence}% {langIsTe ? 'నమ్మకం' : 'confidence'}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-gray-900">{langIsTe ? 'నిర్ధారిత తెగులు' : 'Confirmed Diagnosis'}</h3>
                    <p className="text-lg font-extrabold text-emerald-800">{langIsTe ? diagnosis.disease_te : diagnosis.disease_scientific}</p>
                    <p className="text-xs text-gray-600">
                      {langIsTe ? 'తీవ్రత' : 'Severity'}: {langIsTe ? diagnosis.severity_te : diagnosis.severity_te}
                    </p>
                    {(langIsTe ? diagnosis.root_cause_te : diagnosis.root_cause_te) && (
                      <div>
                        <p className="mb-1 text-xs font-semibold text-gray-600">{langIsTe ? 'కారణం' : 'Root cause'}</p>
                        <p className="text-sm text-gray-700">{langIsTe ? diagnosis.root_cause_te : diagnosis.root_cause_te}</p>
                      </div>
                    )}
                  </div>

                  {/* Box 2: Treatments */}
                  <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                    <p className="text-sm font-bold text-blue-800">{langIsTe ? 'మందు & నివారణ' : 'Medicine & Prevention'}</p>
                    <div className="space-y-2 text-sm text-gray-800">
                      <div>
                        <p className="font-semibold">{langIsTe ? 'మందు' : 'Recommended pesticide'}</p>
                        <p className="text-gray-700">{langIsTe ? diagnosis.recommended_pesticide_te : diagnosis.recommended_pesticide_te}</p>
                      </div>
                      <div>
                        <p className="font-semibold">{langIsTe ? 'ప్రతి లీటరుకు డోసేజ్' : 'Dosage per litre'}</p>
                        <p className="text-gray-700">{langIsTe ? diagnosis.dosage_per_liter : diagnosis.dosage_per_liter}</p>
                      </div>
                      <div>
                        <p className="font-semibold">{langIsTe ? 'స్ప్రే సమయం' : 'Spray timing'}</p>
                        <p className="text-gray-700">{langIsTe ? diagnosis.spray_timing_te : diagnosis.spray_timing_te}</p>
                      </div>
                      <div>
                        <p className="font-semibold">{langIsTe ? 'తక్షణమే చేయాల్సినవి' : 'Immediate steps'}</p>
                        <p className="text-gray-700">{langIsTe ? diagnosis.immediate_steps_te : diagnosis.immediate_steps_te}</p>
                      </div>
                      <div>
                        <p className="font-semibold">{langIsTe ? 'జాగ్రత్తలు' : 'Prevention'}</p>
                        <p className="text-gray-700">{langIsTe ? diagnosis.prevention_te : diagnosis.prevention_te}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isInvalidCrop && (
              <div id="invalid-crop-card" className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                  <AlertTriangle className="h-4 w-4" />
                  పంట ఆకు కాదు / Not a crop leaf
                </div>
                <p className="mt-2 text-sm text-amber-700">
                  {langIsTe
                    ? (diagnosis.root_cause_te || diagnosis.disease_te || 'ఇది పంట ఆకు కాదు. దయచేసి స్పష్టమైన ఆకు ఫోటో తీయండి.')
                    : (diagnosis.crop_en || diagnosis.disease_scientific || 'This is not a plant leaf. Please capture a clearer photo.')}
                </p>
                <Button
                  type="button"
                  onClick={resetImage}
                  className="mt-3 rounded-xl bg-amber-600 text-white hover:bg-amber-700"
                >
                  మళ్లీ తీయండి / Retake Photo
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Recent scans grid */}
        {recentScans.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-gray-600">ఇటీవలి స్కాన్లు / Recent scans</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {recentScans.map((scan) => (
                <button
                  key={scan.id}
                  type="button"
                  onClick={() => ingestHistoryDiagnosis(scan)}
                  className={`group rounded-xl border overflow-hidden text-left transition-colors ${
                    openHistoryId === scan.id
                      ? 'border-emerald-600 ring-2 ring-emerald-600 ring-offset-2'
                      : 'border-gray-100 hover:border-gray-300'
                  }`}
                >
                  <div className="aspect-[4/3] bg-gray-50">
                    <img
                      src={scan.imageBase64 ? `data:${scan.mimeType};base64,${scan.imageBase64}` : ''}
                      alt="scan preview"
                      className="h-full w-full object-cover"
                    />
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

        {/* Floating action row */}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl pr-12"
            onClick={() => router.push('/farm')}
          >
            <Sparkles className="mr-2 h-4 w-4" />
            వినండి / ఇంకా / మీకు తగినది
          </Button>
          <Button
            type="button"
            className="rounded-xl pr-12"
            onClick={() => router.push('/input-store')}
          >
            <ShoppingBag className="mr-2 h-4 w-4" />
            మందు కొనండి / ఇన్పుట్ స్టోర్
          </Button>
          <Button
            type="button"
            variant="outline"
            className="rounded-xl pr-12"
            onClick={() => router.push('/crop-advisory')}
          >
            <Leaf className="mr-2 h-4 w-4" />
            మండి రేట్లు / క్రాప్ సలహా
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

const compressImageToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image()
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
      resolve(canvas.toDataURL('image/jpeg', 0.85).replace(/^data:image\/\\w+;base64,/, ''))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }
    img.src = url
  })
