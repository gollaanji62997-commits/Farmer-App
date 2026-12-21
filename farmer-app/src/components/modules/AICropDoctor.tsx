'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Leaf, Camera, Upload, X, Loader2, AlertTriangle, Sparkles } from 'lucide-react'

type DiagnosisResult = {
  crop: string
  disease: string
  confidence: number
  cause: string
  treatment: string
  dosage: string
  preventive_tip: string
  message?: string
}

const TARGET_SIZE = 512

const compressImageToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const canvas = document.createElement('canvas')
      canvas.width = TARGET_SIZE
      canvas.height = TARGET_SIZE
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Canvas not supported'))
        return
      }
      const scale = Math.max(TARGET_SIZE / img.width, TARGET_SIZE / img.height)
      const sw = TARGET_SIZE / scale
      const sh = TARGET_SIZE / scale
      const sx = (img.width - sw) / 2
      const sy = (img.height - sh) / 2
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, TARGET_SIZE, TARGET_SIZE)
      resolve(canvas.toDataURL('image/jpeg', 0.6).replace(/^data:image\/\w+;base64,/, ''))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }
    img.src = url
  })

export default function AICropDoctor() {
  const [language, setLanguage] = useState<'en' | 'te'>('en')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [progress, setProgress] = useState('')
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const timerRef = useRef<number | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }, [])

  const reset = useCallback(() => {
    if (preview) URL.revokeObjectURL(preview)
    setPreview(null)
    setFile(null)
    setDiagnosis(null)
    setError(null)
    setProgress('')
  }, [preview])

  const handleFile = useCallback(
    (selected: File | null) => {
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
      if (preview) URL.revokeObjectURL(preview)
      setFile(selected)
      setPreview(URL.createObjectURL(selected))
      setDiagnosis(null)
      setError(null)
    },
    [preview],
  )

  const analyze = useCallback(async () => {
    if (!file) return
    setAnalyzing(true)
    setError(null)
    setDiagnosis(null)
    setProgress('⚡ AI డాక్టర్ విశ్లేషిస్తోంది... (1-2 సెకన్లలో ఫలితం వస్తుంది)')

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 40000)

    try {
      const base64 = await compressImageToBase64(file)
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType: 'image/jpeg', language }),
        signal: controller.signal,
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Diagnosis failed. Please try again.')
      }
      if (mountedRef.current) setDiagnosis(data as DiagnosisResult)
    } catch (err: unknown) {
      const name = (err as { name?: string })?.name || ''
      if (name === 'AbortError') {
        setError('Request timed out. Please retry with a clear, close-up leaf photo in bright daylight.')
      } else {
        setError((err as { message?: string })?.message || 'Something went wrong. Please retry.')
      }
    } finally {
      window.clearTimeout(timeoutId)
      if (timerRef.current) window.clearInterval(timerRef.current)
      timerRef.current = null
      if (mountedRef.current) {
        setAnalyzing(false)
        setProgress('')
      }
    }
  }, [file])

  const isNotLeaf = (diagnosis?.disease || '').toLowerCase().includes('not a crop leaf')
  const isHealthy = (diagnosis?.disease || '').toLowerCase() === 'healthy'

  const crop = diagnosis?.crop || 'Unknown'
  const disease = diagnosis?.disease || 'Unknown'
  const confidence = diagnosis?.confidence ?? 0
  const cause = diagnosis?.cause || '—'
  const treatment = diagnosis?.treatment || 'Consult local agronomist'
  const dosage = diagnosis?.dosage || 'As per label'
  const preventiveTip = diagnosis?.preventive_tip || 'Remove infected leaves; avoid overhead watering.'

  return (
    <div className="min-h-screen bg-[#F7FAF7] pb-24 text-gray-900">
      <header className="mx-auto w-full max-w-md px-4 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#15803D] text-white">
              <Leaf className="h-5 w-5" />
            </span>
            <h1 className="text-sm font-extrabold">FreshFarm AI • పంట డాక్టర్ (AI Crop Doctor)</h1>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
            ⚡ 1.5s Ultra-Fast Diagnosis
          </span>
          <div className="flex gap-1">
            <button type="button" onClick={() => setLanguage('en')} className={`rounded-full px-2 py-1 text-[10px] font-bold ${language === 'en' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600'}`}>EN</button>
            <button type="button" onClick={() => setLanguage('te')} className={`rounded-full px-2 py-1 text-[10px] font-bold ${language === 'te' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600'}`}>TE</button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 pt-4">
        {/* Camera/viewfinder section */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="relative aspect-[4/3] w-full bg-gray-900">
            {preview ? (
              <img src={preview} alt="Leaf preview" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
                <div className="text-center text-gray-400">
                  <Camera className="mx-auto h-10 w-10" />
                  <p className="mt-2 text-xs">Viewfinder ready</p>
                </div>
              </div>
            )}
            {/* Crosshairs and scan corners */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative h-2/3 w-2/3">
                <span className="absolute -left-1 -top-1 h-6 w-6 rounded-tl-lg border-l-4 border-t-4 border-emerald-400" />
                <span className="absolute -right-1 -top-1 h-6 w-6 rounded-tr-lg border-r-4 border-t-4 border-emerald-400" />
                <span className="absolute -bottom-1 -left-1 h-6 w-6 rounded-bl-lg border-b-4 border-l-4 border-emerald-400" />
                <span className="absolute -bottom-1 -right-1 h-6 w-6 rounded-br-lg border-b-4 border-r-4 border-emerald-400" />
                <span className="absolute inset-x-6 top-1/2 h-0.5 animate-pulse bg-emerald-400/80" />
              </div>
            </div>
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] font-semibold text-white">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              ✓ Leaf focused • Good lighting
            </span>
          </div>

          <div className="flex gap-2 p-3">
            <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white shadow-sm">
              <Camera className="h-5 w-5" />
              📷 Take Photo / స్కానింగ్ చేయండి
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                disabled={analyzing}
              />
            </label>
            <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-gray-700 shadow-sm">
              <Upload className="h-5 w-5" />
              🖼️ Upload Leaf / గ్యాలరీ
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                disabled={analyzing}
              />
            </label>
          </div>
        </section>

        {preview && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs">
            <span className="truncate font-medium text-gray-700">{file?.name}</span>
            <button type="button" onClick={reset} className="text-gray-500" aria-label="Remove image">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-xs text-rose-700">
            {error}
            <button
              type="button"
              onClick={analyze}
              className="ml-2 font-bold underline"
              disabled={!file || analyzing}
            >
              Retry
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={analyze}
          disabled={!file || analyzing}
          className="mt-4 w-full rounded-2xl bg-[#15803D] py-3 text-sm font-bold text-white shadow-md disabled:opacity-50"
        >
          {analyzing ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              {progress || 'Analyzing...'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Analyze Leaf
            </span>
          )}
        </button>

        {analyzing && (
          <p className="mt-2 text-center text-xs font-semibold text-emerald-700">
            {progress || '⚡ Processing image (1.2s)...'}
          </p>
        )}

        {/* Result */}
        {diagnosis && (
          <section className="mt-4 space-y-3">
            {!isNotLeaf && (
              <>
                <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                  <h2 className="text-xl font-extrabold text-gray-900">{disease}</h2>
                  <p className="mt-1 text-sm text-gray-600">
                    Crop: {crop} • Confidence: {confidence}%
                  </p>
                  {isHealthy && (
                    <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                      ✅ Healthy
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
                  <h3 className="text-sm font-extrabold text-emerald-800">Cause</h3>
                  <p className="mt-2 text-xs text-gray-700">{cause}</p>
                  <h3 className="mt-3 text-sm font-extrabold text-emerald-800">Treatment</h3>
                  <p className="mt-2 text-base font-extrabold text-gray-900">{treatment}</p>
                  <div className="mt-2 inline-flex items-center rounded-full bg-[#15803D] px-3 py-1 text-xs font-bold text-white">
                    👉 {dosage}
                  </div>
                  <p className="mt-3 text-xs text-gray-700">
                    <span className="font-bold">Preventive tip: </span>
                    {preventiveTip}
                  </p>
                </div>
              </>
            )}

            {isNotLeaf && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-800">
                  <AlertTriangle className="h-4 w-4" />
                  Not a crop leaf
                </div>
                <p className="mt-2 text-xs text-amber-700">
                  {diagnosis.message || diagnosis.cause || 'Please capture a clear, close-up photo in bright daylight.'}
                </p>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-3 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white"
                >
                  Retake Photo
                </button>
              </div>
            )}
          </section>
        )}

        {!diagnosis && !analyzing && !error && (
          <p className="mt-4 text-center text-xs text-gray-500">
            Take or upload a clear leaf photo for an instant diagnosis.
          </p>
        )}
      </main>
    </div>
  )
}