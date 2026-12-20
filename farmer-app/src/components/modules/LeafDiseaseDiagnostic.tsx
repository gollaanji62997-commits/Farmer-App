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
} from 'lucide-react'
import { useState, useCallback, useEffect, useRef } from 'react'

interface DiseaseAnalysisResult {
  visible: string
  diagnosis: string
  care: string
  prevention: string
  confidence: string
  clearEnough: boolean
}

export default function LeafDiseaseDiagnostic() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [result, setResult] = useState<DiseaseAnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedLanguage, setSelectedLanguage] = useState<'Telugu' | 'Hindi' | 'English'>('Telugu')
  const [selectedCrop, setSelectedCrop] = useState('Auto-Detect')
  const [diagnosisData, setDiagnosisData] = useState<any>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speechError, setSpeechError] = useState<string | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraStarting, setCameraStarting] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const mountedRef = useRef(true)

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

  const stripMarkdown = (text: string): string =>
    text
      .replace(/[#*]\s?/g, '')
      .replace(/^-+\s+/gm, '')
      .replace(/^\s*[-*#]+\s+/gm, '')
      .replace(/^\s{2,}/gm, '')
      .trim()

  const languageVoices: Record<string, string> = {
    Telugu: 'te-IN',
    Hindi: 'hi-IN',
    English: 'en-IN',
  }

  const getVoiceLanguage = (lang: string): string => languageVoices[lang] || 'en-IN'

  const stopSpeech = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis?.cancel()
    } catch {
      // no-op
    }
    setIsSpeaking(false)
  }, [])

  const speak = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechError('Text-to-speech is not available in this browser.')
      return
    }

    const synth = window.speechSynthesis
    if (!synth || !result || !result.clearEnough) {
      setSpeechError(
        result
          ? 'The photo is not clear enough for a confident reading.'
          : 'There is no advice to read aloud.',
      )
      return
    }

    try {
      synth.cancel()
      setSpeechError(null)

      const cleanText = stripMarkdown(
        [result.visible, result.diagnosis, result.care, result.prevention].filter(Boolean).join('\n'),
      )
      if (!cleanText) {
        setSpeechError('There is no text to read aloud.')
        return
      }

      const utterance = new SpeechSynthesisUtterance(cleanText)
      const preferredLang = getVoiceLanguage(selectedLanguage)
      utterance.lang = preferredLang || 'en-US'
      const chosen = synth.getVoices().find((v) => v.lang?.startsWith(preferredLang))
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
  }, [result, selectedLanguage])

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
      // Release any old stream before opening a new one.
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

  const setSelectedImage = useCallback(
    (selected: File) => {
      setFile(selected)
      setResult(null)
      setError(null)
      setSpeechError(null)
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old)
        return URL.createObjectURL(selected)
      })
    },
    [],
  )

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files?.[0]
      // Reset so picking the same file again still fires onChange.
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
    setResult(null)
    setDiagnosisData(null)
    setError(null)
    setCameraError(null)
  }, [stopCamera, stopSpeech])

  const analyzeLeaf = useCallback(
    async (overrideFile?: File) => {
      const targetFile = overrideFile ?? file
      if (!targetFile) return

      setIsAnalyzing(true)
      setError(null)
      setResult(null)
      stopSpeech()

      const attemptRequest = async (): Promise<{ ok: boolean; reply?: string; status?: number; message?: string; data?: any }> => {
        const base64 = await compressImageToBase64(targetFile)

        const res = await fetch('/api/diagnose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType: 'image/jpeg',
            language: selectedLanguage,
            crop: selectedCrop,
          }),
        })

        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.success) {
          return {
            ok: false,
            status: data?.status || res.status,
            message: data?.message || 'Leaf diagnosis service failed',
          }
        }

        return { ok: true, reply: data.reply, data }
      }

      const parseGeminiResponse = (raw: string): DiseaseAnalysisResult => {
        const lower = raw.toLowerCase()

        const confidenceMatch = lower.match(/(\d{1,2})\s*%/)
        const confidence = confidenceMatch ? `${confidenceMatch[1]}%` : 'Estimated'

        const unclear =
          lower.includes('unclear') ||
          lower.includes('blurry') ||
          lower.includes('not clear') ||
          lower.includes('low confidence') ||
          lower.includes('cannot see') ||
          lower.includes('image too small') ||
          lower.includes('cannot be determined')

        const sections: Record<string, string> = { visible: '', diagnosis: '', care: '', prevention: '' }

        let current: keyof typeof sections | null = null
        for (const line of raw.split('\n')) {
          const trimmed = line.trim()
          if (!trimmed) continue
          if (trimmed.includes('visible on the leaf')) {
            current = 'visible'
            sections.visible = trimmed.replace(/^[^:]*:\s*/, '')
            continue
          }
          if (/most likely/.test(trimmed) || /likely issue/.test(trimmed) || /diagnosis/.test(trimmed)) {
            current = 'diagnosis'
            sections.diagnosis = trimmed.replace(/^[^:]*:\s*/, '')
            continue
          }
          if (/immediate/.test(trimmed) && /care/.test(trimmed)) {
            current = 'care'
            sections.care = trimmed.replace(/^[^:]*:\s*/, '')
            continue
          }
          if (/prevention/.test(trimmed)) {
            current = 'prevention'
            sections.prevention = trimmed.replace(/^[^:]*:\s*/, '')
            continue
          }
          if (current) sections[current] = sections[current] + '\n' + trimmed
        }

        const pick = (key: keyof typeof sections): string => {
          const value = sections[key].trim()
          if (value) return value
          if (key === 'visible') return 'The photo does not show obvious leaf-specific symptoms clearly.'
          if (key === 'diagnosis')
            return unclear
              ? 'The leaf photo is unclear, so no confident diagnosis can be given.'
              : 'The photo suggests a possible leaf issue that needs closer inspection.'
          if (key === 'care') return 'Inspect the leaf closely and confirm with a local agriculture officer before any treatment.'
          return 'Keep crop records, rotate varieties where possible, and follow local best practices.'
        }

        return {
          visible: pick('visible'),
          diagnosis: pick('diagnosis'),
          care: pick('care'),
          prevention: pick('prevention'),
          confidence,
          clearEnough: !unclear,
        }
      }

      try {
        let first = await attemptRequest()

        if (!first.ok && isGeminiOverloadError(first.status ?? 0, first.message ?? '')) {
          await new Promise((resolve) => setTimeout(resolve, 1500))
          first = await attemptRequest()
        }

        if (first.ok && (first as any).data) {
          const data = (first as any).data
          setDiagnosisData(data)
          const unclear = data.status !== 'clear' || (typeof data.confidence === 'number' && data.confidence < 75)
          setResult({
            visible: Array.isArray(data.visualProof) ? data.visualProof.join('\n') : '',
            diagnosis: data.diseaseName || 'Unknown',
            care: data.prescription?.applicationMethod || (unclear ? 'Retake a clearer photo.' : 'Consult local agriculture officer.'),
            prevention: data.prescription?.organicOption || 'Follow local best practices.',
            confidence: typeof data.confidence === 'number' ? `${data.confidence}%` : 'Estimated',
            clearEnough: !unclear,
          })
        } else if (first.ok && first.reply) {
          setResult(parseGeminiResponse(first.reply))
        } else {
          setResult({
            visible: 'The advisory service could not process the photo.',
            diagnosis: first.message ? `Service issue: ${first.message}` : 'The advisory service is unavailable right now.',
            care: 'Try again shortly or consult a local agriculture officer.',
            prevention: 'Keep the leaf photo and try with a clearer image.',
            confidence: 'N/A',
            clearEnough: false,
          })
        }
      } catch (err: unknown) {
        setResult({
          visible: 'The request could not be completed.',
          diagnosis: (err as { message?: string })?.message || 'Something went wrong.',
          care: 'Try again or consult a local agriculture officer.',
          prevention: 'Use a clearer, well-lit leaf photo next time.',
          confidence: 'N/A',
          clearEnough: false,
        })
      } finally {
        if (mountedRef.current) setIsAnalyzing(false)
      }
    },
    [file, selectedLanguage, selectedCrop, stopSpeech],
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
              {/* Scan frame overlay */}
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

        <div className="flex flex-wrap gap-2">
          {(['Telugu', 'Hindi', 'English'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => {
                setSelectedLanguage(lang)
                stopSpeech()
              }}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                selectedLanguage === lang ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {lang}
            </button>
          ))}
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

        {result && result.clearEnough && (
          <div className="max-h-[55vh] overflow-y-auto pr-2">
            <div className="animate-in fade-in space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                <Leaf className="h-4 w-4" />
                Analysis Result
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-gray-100 bg-white p-3">
                  <p className="text-xs text-gray-400">Detected Condition</p>
                  <p className="mt-0.5 text-base font-bold text-gray-900">{result.diagnosis}</p>
                </div>
                <div className="rounded-lg border border-gray-100 bg-white p-3">
                  <p className="text-xs text-gray-400">Confidence</p>
                  <p className="mt-0.5 text-base font-bold text-emerald-700">{result.confidence}</p>
                </div>
                <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                  <p className="text-xs text-emerald-600">Recommendation</p>
                  <p className="mt-0.5 text-base font-bold text-emerald-800">{result.care}</p>
                </div>
              </div>

              <div className="mt-2 space-y-2">
                {mapGeminiSection('visible', result.visible)}
                {mapGeminiSection('diagnosis', result.diagnosis)}
                {mapGeminiSection('care', result.care)}
                {mapGeminiSection('prevention', result.prevention)}
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-700">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                <span>
                  Confirm with a local agriculture officer, Rythu Bharosa, or a verified expert before spraying any
                  chemical.
                </span>
              </div>

              <div className="mt-2 flex justify-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={speak}
                  disabled={isSpeaking || !('speechSynthesis' in window)}
                >
                  <Volume2 className="mr-2 h-4 w-4" />
                  Listen
                </Button>
                {isSpeaking && (
                  <Button type="button" variant="outline" size="sm" onClick={stopSpeech}>
                    <VolumeX className="mr-2 h-4 w-4" />
                    Stop
                  </Button>
                )}
              </div>

              {speechError && <p className="text-center text-sm text-red-600">{speechError}</p>}
            </div>
          </div>
        )}

        {diagnosisData?.prescription && (
          <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/60 p-4">
            <p className="text-sm font-bold text-blue-800">Show at Pesticide Shop</p>
            <p className="text-sm text-gray-800"><span className="font-semibold">Chemical:</span> {diagnosisData.prescription.chemicalName}</p>
            <p className="text-sm text-gray-800"><span className="font-semibold">Dosage per liter:</span> {diagnosisData.prescription.dosagePerLiter}</p>
            <p className="text-sm text-gray-800"><span className="font-semibold">Dosage per acre:</span> {diagnosisData.prescription.dosagePerAcre}</p>
            <p className="text-sm text-gray-800"><span className="font-semibold">Application:</span> {diagnosisData.prescription.applicationMethod}</p>
            <p className="text-sm text-gray-800"><span className="font-semibold">Organic option:</span> {diagnosisData.prescription.organicOption}</p>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Diagnosis: ${diagnosisData.diseaseName}\nChemical: ${diagnosisData.prescription.chemicalName}\nDosage: ${diagnosisData.prescription.dosagePerLiter}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-bold text-white"
            >
              Share on WhatsApp
            </a>
          </div>
        )}

        {result && !result.clearEnough && (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
              <AlertTriangle className="h-4 w-4" />
              Unclear Photo
            </div>
            <p className="text-sm text-amber-700">{result.diagnosis}</p>
            <p className="text-sm text-amber-700">What is visible on the leaf: {result.visible}</p>
            <p className="text-sm text-amber-700">Immediate steps: {result.care}</p>
            <p className="text-sm text-amber-700">Prevention: {result.prevention}</p>
            <p className="text-xs text-amber-600">Confidence: {result.confidence}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const mapGeminiSection = (label: string, value: string) => {
  if (!value.trim()) return null
  return (
    <div key={label} className="space-y-1">
      <p className="text-sm font-semibold capitalize text-gray-700">{label}</p>
      <p className="text-sm leading-relaxed text-gray-600">{value.trim()}</p>
    </div>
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

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Failed to read file as base64'))
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
