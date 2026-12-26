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
  MessageCircle,
} from 'lucide-react'
import { useState, useCallback, useEffect, useRef } from 'react'
import { useLanguageStore, getSavedLanguage } from '@/stores/useLanguageStore'
import { LANGUAGES, type LanguageCode } from '@/lib/translations'

interface Treatment {
  pesticide: string
  dosage: string
  organic: string
}

interface CropDoctorResult {
  isPlantLeaf: boolean
  confidence: number
  rejectionReasonTe: string
  rejectionReasonEn: string
  cropNameTe: string
  cropNameEn: string
  diseaseNameTe: string
  diseaseNameEn: string
  severity: string
  causeTe: string
  causeEn: string
  chemicalTreatmentTe: string[]
  chemicalTreatmentEn: string[]
  organicTreatmentTe: string[]
  organicTreatmentEn: string[]
  preventionTe: string[]
  preventionEn: string[]
}

type DiagnosisResult = CropDoctorResult

function buildSpokenSummary(d: DiagnosisResult, lang: 'te' | 'en'): string {
  if (d.isPlantLeaf) {
    const parts: string[] = []
    const crop = lang === 'te' ? d.cropNameTe : d.cropNameEn
    const disease = lang === 'te' ? d.diseaseNameTe : d.diseaseNameEn
    const cause = lang === 'te' ? d.causeTe : d.causeEn
    const prevention = lang === 'te' ? d.preventionTe : d.preventionEn
    if (crop) parts.push(lang === 'te' ? `పంట: ${crop}.` : `Crop: ${crop}.`)
    if (disease) parts.push(lang === 'te' ? `తెగులు: ${disease}.` : `Disease: ${disease}.`)
    if (typeof d.confidence === 'number') parts.push(lang === 'te' ? `నమ్మకం: ${d.confidence} శాతం.` : `Confidence: ${d.confidence} percent.`)
    if (cause) parts.push(cause)
    if (Array.isArray(prevention) && prevention.length) parts.push(prevention.join('. '))
    return parts.join(' ')
  }
  return lang === 'te' ? d.rejectionReasonTe : d.rejectionReasonEn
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

export default function LeafDiseaseDiagnostic() {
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

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const mountedRef = useRef(true)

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
    const lang = selectedLanguage === 'te' ? 'te' : 'en'
    const summary = diagnosis ? buildSpokenSummary(diagnosis, lang) : ''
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
  }, [stopCamera, stopSpeech])

  const analyzeLeaf = useCallback(
    async (overrideFile?: File) => {
      const targetFile = overrideFile ?? file
      if (!targetFile) return

      setIsAnalyzing(true)
      setError(null)
      setDiagnosis(null)
      stopSpeech()

      const attemptRequest = async (): Promise<{
        ok: boolean
        data?: any
        status?: number
        message?: string
      }> => {
        const base64 = await compressImageToBase64(targetFile)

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
          const data = first.data as DiagnosisResult
          setDiagnosis(data)
          const lang = selectedLanguage === 'te' ? 'te' : 'en'
          const summary = buildSpokenSummary(data, lang)
          if (summary) {
            // Auto-read after state update.
            setTimeout(() => speakText(summary, selectedLanguage), 100)
          }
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

  const isCropLeaf = diagnosis?.isPlantLeaf === true
  const isNotLeaf = diagnosis?.isPlantLeaf === false

  const langIsTe = selectedLanguage === 'te'
  const t = (te: string, en: string) => (langIsTe ? te : en)
  const arr = (te: string[], en: string[]) => (langIsTe ? te : en)


  return (
    <Card className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="h-1.5 bg-gradient-to-r from-emerald-400 to-emerald-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-100 p-2">
            <Scan className="h-4 w-4 text-emerald-700" />
          </div>
          <div>
            <CardTitle className="text-lg font-bold text-gray-900">AI Leaf Disease Diagnosis</CardTitle>
            <p className="text-xs text-gray-500">Scan a leaf with the camera or upload a photo</p>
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
                Live camera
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
                    Diagnosing...
                  </>
                ) : (
                  <>
                    <Camera className="mr-2 h-4 w-4" />
                    Capture &amp; Diagnose
                  </>
                )}
              </Button>
              <Button type="button" variant="outline" className="rounded-xl" onClick={stopCamera} disabled={isAnalyzing}>
                <CameraOff className="mr-2 h-4 w-4" />
                Stop
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border-2 border-dashed border-gray-200 bg-[#F7FAF7] p-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Camera className="h-6 w-6" />
            </div>
            <p className="mt-2 text-sm font-semibold text-gray-800">Point the camera at one leaf</p>
            <p className="mt-0.5 text-xs text-gray-500">Fill the frame, keep the light bright, hold still.</p>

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
                    Starting camera...
                  </>
                ) : (
                  <>
                    <Camera className="mr-2 h-4 w-4" />
                    Scan with camera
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
                Upload from Gallery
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
              Change / Remove
            </button>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-600">Select Crop</p>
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
          <p className="text-xs font-semibold text-gray-600">Language</p>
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
              Analyzing...
            </>
          ) : (
            <>
              <Scan className="mr-2 h-4 w-4" />
              Analyze photo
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
                ▶ Start / Read Aloud
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={stopSpeech}
                disabled={!isSpeaking}
                className="rounded-xl"
              >
                <VolumeX className="mr-2 h-4 w-4" />
                ■ Stop
              </Button>
              {isSpeaking && <span className="text-xs text-gray-500">Reading aloud…</span>}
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
                          {langIsTe ? diagnosis.cropNameTe : diagnosis.cropNameEn}
                        </span>
                      </div>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        {diagnosis.confidence}% {langIsTe ? 'నమ్మకం' : 'confidence'}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-gray-900">{langIsTe ? 'నిర్ధారిత తెగులు' : 'Confirmed Diagnosis'}</h3>
                    <p className="text-lg font-extrabold text-emerald-800">{langIsTe ? diagnosis.diseaseNameTe : diagnosis.diseaseNameEn}</p>
                    <p className="text-xs text-gray-600">
                      {langIsTe ? 'తీవ్రత' : 'Severity'}: {diagnosis.severity}
                    </p>
                    {(langIsTe ? diagnosis.causeTe : diagnosis.causeEn) && (
                      <div>
                        <p className="mb-1 text-xs font-semibold text-gray-600">{langIsTe ? 'కారణం' : 'Cause'}</p>
                        <p className="text-sm text-gray-700">{langIsTe ? diagnosis.causeTe : diagnosis.causeEn}</p>
                      </div>
                    )}
                  </div>

                  {/* Box 2: Treatments */}
                  <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                    <p className="text-sm font-bold text-blue-800">{langIsTe ? 'మందు & నివారణ' : 'Treatment & Prevention'}</p>
                    <div className="space-y-2 text-sm text-gray-800">
                      <div>
                        <p className="font-semibold">{langIsTe ? 'రసాయన చికిత్స' : 'Chemical treatment'}</p>
                        <ul className="list-disc pl-5">
                          {(langIsTe ? diagnosis.chemicalTreatmentTe : diagnosis.chemicalTreatmentEn).map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold">{langIsTe ? 'సేంద్రియ చికిత్స' : 'Organic treatment'}</p>
                        <ul className="list-disc pl-5">
                          {(langIsTe ? diagnosis.organicTreatmentTe : diagnosis.organicTreatmentEn).map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold">{langIsTe ? 'జాగ్రత్తలు' : 'Prevention'}</p>
                        <ul className="list-disc pl-5">
                          {(langIsTe ? diagnosis.preventionTe : diagnosis.preventionEn).map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isNotLeaf && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                  <AlertTriangle className="h-4 w-4" />
                  Not a crop leaf
                </div>
                <p className="mt-2 text-sm text-amber-700">
                  {langIsTe
                    ? (diagnosis.rejectionReasonTe || diagnosis.rejectionReasonEn || 'ఇది పంట ఆకు కాదు. దయచేసి స్పష్టమైన ఆకు ఫోటో తీయండి.')
                    : (diagnosis.rejectionReasonEn || diagnosis.rejectionReasonTe || 'This is not a crop leaf. Please capture a clear photo of a plant leaf.')}
                </p>
                <Button
                  type="button"
                  onClick={resetImage}
                  className="mt-3 rounded-xl bg-amber-600 text-white hover:bg-amber-700"
                >
                  Retake Photo
                </Button>
              </div>
            )}
          </div>
        )}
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
      resolve(canvas.toDataURL('image/jpeg', 0.85).replace(/^data:image\/\w+;base64,/, ''))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }
    img.src = url
  })
