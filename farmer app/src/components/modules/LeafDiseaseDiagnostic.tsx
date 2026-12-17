'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Scan, CheckCircle, Upload, X, Leaf, AlertTriangle, Volume2, VolumeX } from 'lucide-react'
import { useState, useCallback, useEffect } from 'react'

type Severity = 'low' | 'moderate' | 'high'

interface DiseaseAnalysisResult {
  visible: string
  diagnosis: string
  care: string
  prevention: string
  confidence: string
  clearEnough: boolean
}

type GeminiError = {
  status?: number
  message: string
}

export default function LeafDiseaseDiagnostic() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [result, setResult] = useState<DiseaseAnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedLanguage, setSelectedLanguage] = useState<'Telugu' | 'Hindi' | 'English'>('Telugu')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speechError, setSpeechError] = useState<string | null>(null)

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
      second: '2-digit',
    })

  const isGeminiOverloadError = (status: number, message: string): boolean => {
    if (status === 429 || status === 503) return true
    const lower = message.toLowerCase()
    if (lower.includes('high demand') || lower.includes('overloaded') || lower.includes('rate limit')) {
      return true
    }
    return false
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
      (window.speechSynthesis as SpeechSynthesis)?.cancel()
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

    const synth = window.speechSynthesis as SpeechSynthesis | undefined
    if (!synth || !result || !result.clearEnough) {
      if (result && !result.clearEnough) {
        setSpeechError('The photo is not clear enough for a confident reading.')
      } else {
        setSpeechError('There is no advice to read aloud.')
      }
      return
    }

    try {
      synth.cancel()
      setSpeechError(null)

      const cleanText = stripMarkdown(
        [result.visible, result.diagnosis, result.care, result.prevention].filter(Boolean).join('\n')
      )
      if (!cleanText) {
        setSpeechError('There is no text to read aloud.')
        return
      }

      const utterance = new SpeechSynthesisUtterance(cleanText)
      const preferredLang = getVoiceLanguage(selectedLanguage)
      utterance.lang = preferredLang || 'en-US'

      const chosen = synth.getVoices().find((v) => v.lang?.startsWith(preferredLang))
      if (chosen) {
        utterance.voice = chosen
      }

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

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files?.[0]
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

      setFile(selected)
      setResult(null)
      setError(null)
      const objectUrl = URL.createObjectURL(selected)
      setPreview(objectUrl)
    },
    []
  )

  const resetImage = useCallback(() => {
    stopSpeech()
    if (preview) URL.revokeObjectURL(preview)
    setFile(null)
    setPreview(null)
    setResult(null)
    setError(null)
  }, [preview, stopSpeech])

  const analyzeLeaf = useCallback(async () => {
    if (!file || !preview) return

    setIsAnalyzing(true)
    setError(null)
    setResult(null)
    stopSpeech()

    const attemptRequest = async (): Promise<{ ok: boolean; reply?: string; status?: number; message?: string }> => {
      const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY
      if (!apiKey) {
        throw new Error('Gemini API key missing in .env.local')
      }

      const base64 = (await fileToBase64(file)).replace(/^data:image\/\w+;base64,/, '')
      const languageInstruction =
        selectedLanguage === 'Telugu'
          ? 'Respond fully in Telugu using Telugu script.'
          : selectedLanguage === 'Hindi'
          ? 'Respond fully in Hindi using Devanagari script.'
          : 'Respond fully in simple English.'

      const payload = {
        contents: [
          {
            parts: [
              { text: `You are an expert agricultural advisor for farmers.

The farmer has uploaded a leaf photo. Inspect only what is actually visible on the leaf in the photo: spots, discoloration, yellowing, wilting, holes, veins, and any pests on the leaf surface.

If the photo is blurry or unclear, do not fabricate a diagnosis. Say clearly that the photo is unclear and what is visible anyway.

Language instruction: ${languageInstruction}

Important: keep the answer practical and in the chosen language, with short headings and bullet points. Do not use markdown symbols like # or *. Do not output raw markdown.

Required structure:
1) What is visible on the leaf
2) Most likely disease / deficiency / pest issue (or why it is unclear)
3) Immediate practical steps & organic/chemical care. Advise confirming with the local agriculture officer, Rythu Bharosa, or a verified expert before spraying any chemical.
4) Prevention for the crop

Use these exact heading labels in the chosen language:
- What is visible on the leaf
- Most likely issue
- Immediate care steps
- Prevention` },
              { inlineData: { mimeType: file.type, data: base64 } },
            ],
          },
        ],
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )

      const data = await res.json()
      if (!res.ok) {
        const message = (data as { error?: { message?: string } })?.error?.message || 'Gemini API request failed'
        const status = res.status
        return { ok: false, status, message }
      }

      const replyText =
        typeof (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> })?.candidates?.[0]
          ?.content?.parts?.[0]?.text === 'string'
          ? (data.candidates[0].content.parts[0].text as string)
          : 'No advice generated. Please try again.'

      return { ok: true, reply: replyText }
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

      const sections: Record<string, string> = {
        visible: '',
        diagnosis: '',
        care: '',
        prevention: '',
      }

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
        if (current) {
          sections[current] = sections[current] + '\n' + trimmed
        }
      }

      const pick = (key: keyof typeof sections): string => {
        let value = sections[key].trim()
        if (value) return value
        if (key === 'visible') return 'The photo does not show obvious leaf-specific symptoms clearly.'
        if (key === 'diagnosis') return unclear ? 'The leaf photo is unclear, so no confident diagnosis can be given.' : 'The photo suggests a possible leaf issue that needs closer inspection.'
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
        setIsAnalyzing(true)
        await new Promise((resolve) => setTimeout(resolve, 1500))
        const retry = await attemptRequest()
        first = retry
      }

      if (first.ok && first.reply) {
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
      setIsAnalyzing(false)
    }
  }, [file, preview, selectedLanguage, stopSpeech])

  useEffect(() => {
    return () => {
      stopSpeech()
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview, stopSpeech])

  return (
    <Card className="rounded-2xl border border-gray-100 shadow-sm bg-white overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-emerald-400 to-emerald-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-emerald-100 border border-emerald-200">
            <Scan className="h-4 w-4 text-emerald-700" />
          </div>
          <div>
            <CardTitle className="text-lg font-bold text-gray-900">AI Leaf Disease Diagnosis</CardTitle>
            <p className="text-xs text-gray-500">Upload a clear leaf photo for Gemini Vision analysis</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <p className="text-xs text-red-600 bg-red-50 rounded-lg border border-red-200 p-2">{error}</p>
        )}

        <div className="relative">
          <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/40 p-5 text-center">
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
              className="cursor-pointer inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors shadow-sm"
            >
              <Upload className="h-4 w-4" />
              Upload Leaf Photo
            </label>
            {file && (
              <p className="mt-2 text-xs text-gray-500">
                <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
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
          {preview && (
            <div className="relative mt-4 rounded-xl overflow-hidden border border-gray-100 shadow-sm">
              <img src={preview} alt="Uploaded leaf preview" className="w-full h-48 object-cover" />
              <button
                type="button"
                onClick={resetImage}
                className="absolute top-2 right-2 flex items-center gap-1 rounded-lg bg-white/80 backdrop-blur-sm px-2 py-1 text-xs font-medium text-gray-600 shadow border border-gray-100 hover:bg-white transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                Change / Remove Photo
              </button>
            </div>
          )}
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
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                selectedLanguage === lang ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        <Button
          className="w-full rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-200/40"
          onClick={analyzeLeaf}
          disabled={!file || !preview || isAnalyzing}
        >
          {isAnalyzing ? (
            <>
              <Scan className="h-4 w-4 mr-2 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Scan className="h-4 w-4 mr-2" />
              Analyze Leaf
            </>
          )}
        </Button>

        {result && result.clearEnough && (
          <div className="max-h-[55vh] overflow-y-auto pr-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3 animate-in fade-in">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                <Leaf className="h-4 w-4" />
                Analysis Result
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <p className="text-xs text-gray-400">Detected Condition</p>
                  <p className="text-base font-bold text-gray-900 mt-0.5">{result.diagnosis}</p>
                </div>
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <p className="text-xs text-gray-400">Confidence</p>
                  <p className="text-base font-bold text-emerald-700 mt-0.5">{result.confidence}</p>
                </div>
                <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-3">
                  <p className="text-xs text-emerald-600">Recommendation</p>
                  <p className="text-base font-bold text-emerald-800 mt-0.5">{result.care}</p>
                </div>
              </div>

              <div className="space-y-2 mt-2">
                {mapGeminiSection('visible', result.visible)}
                {mapGeminiSection('diagnosis', result.diagnosis)}
                {mapGeminiSection('care', result.care)}
                {mapGeminiSection('prevention', result.prevention)}
              </div>

              <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 rounded-lg border border-amber-200 p-2">
                <AlertTriangle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                <span>Confirm with a local agriculture officer, Rythu Bharosa, or a verified expert before spraying any chemical.</span>
              </div>

              <div className="flex justify-center gap-3 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={speak}
                  disabled={isSpeaking || !('speechSynthesis' in window)}
                >
                  <Volume2 className="h-4 w-4 mr-2" />
                  Listen
                </Button>
                {isSpeaking && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={stopSpeech}
                  >
                    <VolumeX className="h-4 w-4 mr-2" />
                    Stop
                  </Button>
                )}
              </div>

              {speechError && (
                <p className="text-sm text-red-600 text-center">{speechError}</p>
              )}
              {!('speechSynthesis' in window) && typeof window !== 'undefined' && (
                <p className="text-sm text-gray-400 text-center">Text-to-speech is not available in this browser.</p>
              )}
            </div>
          </div>
        )}

        {result && !result.clearEnough && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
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
      <p className="text-sm font-semibold text-gray-700">{label}</p>
      <p className="text-sm text-gray-600 leading-relaxed">{value.trim()}</p>
    </div>
  )
}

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
