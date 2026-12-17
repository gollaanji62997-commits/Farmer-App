'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { useAuthStore } from '@/stores/auth-store'
import { useI18nStore } from '@/stores/i18n-store'
import { useTeluguSpeech } from '@/hooks/useTeluguSpeech'
import {
  AlertTriangle,
  CloudSun,
  Droplets,
  Bug,
  Leaf,
  Thermometer,
  Wind,
  Sun,
  CloudRain,
  Sprout,
  Send,
  CheckCircle,
  Clock,
  FileText,
  Upload,
  X,
  Bell,
  Shield,
  Beaker,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface AdvisoryAlert {
  id: string
  type: 'PEST' | 'WEATHER' | 'SOIL' | 'MARKET'
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
  title: string
  description: string
  date: Date
  actionRequired?: string
}

interface ExpertQuery {
  id: string
  question: string
  category: string
  status: 'PENDING' | 'ANSWERED'
  answer?: string
  createdAt: Date
}

const mockAlerts: AdvisoryAlert[] = [
  {
    id: 'alert-1',
    type: 'PEST',
    severity: 'HIGH',
    title: 'Aphid Infestation Warning',
    description:
      'High aphid activity detected in the Nashik region. Inspect your tomato and pepper crops immediately. Apply neem oil spray or introduce ladybugs as natural predators.',
    date: new Date(),
    actionRequired: 'Inspect crops within 24 hours',
  },
  {
    id: 'alert-2',
    type: 'WEATHER',
    severity: 'MEDIUM',
    title: 'Heavy Rain Expected Tomorrow',
    description:
      'Moderate to heavy rainfall (40-60mm) expected in your area tomorrow. Secure loose farming equipment and ensure proper drainage in fields to prevent waterlogging.',
    date: new Date(Date.now() - 1000 * 60 * 60 * 2),
    actionRequired: 'Prepare drainage channels',
  },
  {
    id: 'alert-3',
    type: 'SOIL',
    severity: 'LOW',
    title: 'Soil Moisture Advisory',
    description:
      'Soil moisture levels are optimal for root crops. Consider reducing irrigation frequency for the next 3 days to prevent root rot in potato fields.',
    date: new Date(Date.now() - 1000 * 60 * 60 * 5),
  },
  {
    id: 'alert-4',
    type: 'PEST',
    severity: 'MEDIUM',
    title: 'Fungal Disease Alert',
    description:
      'Early blight symptoms reported in nearby farms. Apply copper-based fungicide preventively on your tomato plants. Remove any affected leaves immediately.',
    date: new Date(Date.now() - 1000 * 60 * 60 * 8),
    actionRequired: 'Apply fungicide within 48 hours',
  },
  {
    id: 'alert-5',
    type: 'MARKET',
    severity: 'LOW',
    title: 'Tomato Prices Rising',
    description:
      'Tomato wholesale prices have increased by 15% this week due to supply shortage. Consider holding inventory for better margins or increasing listings.',
    date: new Date(Date.now() - 1000 * 60 * 60 * 12),
  },
]

const weatherForecast = [
  { day: 'Today', icon: Sun, temp: '32°C', condition: 'Sunny', humidity: '45%' },
  { day: 'Tomorrow', icon: CloudRain, temp: '28°C', condition: 'Heavy Rain', humidity: '82%' },
  { day: 'Wednesday', icon: CloudSun, temp: '30°C', condition: 'Partly Cloudy', humidity: '60%' },
  { day: 'Thursday', icon: Sun, temp: '33°C', condition: 'Clear', humidity: '40%' },
  { day: 'Friday', icon: Droplets, temp: '29°C', condition: 'Light Rain', humidity: '70%' },
]

const soilTips = [
  {
    title: 'Optimal pH Level',
    value: '6.2 - 7.0',
    status: 'good',
    icon: Beaker,
    description: 'Your soil pH is within the ideal range for most vegetable crops.',
  },
  {
    title: 'Nitrogen Content',
    value: 'Medium',
    status: 'warning',
    icon: Sprout,
    description: 'Consider adding organic compost to boost nitrogen levels for leafy greens.',
  },
  {
    title: 'Organic Matter',
    value: '3.8%',
    status: 'good',
    icon: Leaf,
    description: 'Good organic matter content. Continue adding mulch and compost regularly.',
  },
  {
    title: 'Drainage Quality',
    value: 'Excellent',
    status: 'good',
    icon: Droplets,
    description: 'Well-drained soil. Ensure drainage channels are clear before rain events.',
  },
]

const mockQueries: ExpertQuery[] = [
  {
    id: 'q-1',
    question: 'How do I manage whiteflies on my cucumber plants organically?',
    category: 'Pest Control',
    status: 'ANSWERED',
    answer:
      'For organic whitefly control: 1) Use yellow sticky traps, 2) Spray neem oil solution (5ml/L), 3) Release Encarsia formosa wasps, 4) Plant marigolds as trap crops nearby.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
  },
  {
    id: 'q-2',
    question: 'What is the best time to harvest onions for maximum shelf life?',
    category: 'Harvesting',
    status: 'ANSWERED',
    answer:
      'Harvest onions when 50-70% of tops have fallen over naturally. Cure them in a dry, well-ventilated area for 2-3 weeks before storage.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5),
  },
]

function formatAdvisoryMarkdown(raw: string): string {
  return raw
    .split('\n')
    .map((line) => {
      const trimmed = line.trim()
      if (!trimmed) return ''
      if (/^#{1,3}\s/.test(trimmed)) {
        const level = trimmed.match(/^#+/)?.[0].length || 1
        const text = trimmed.replace(/^#+\s+/, '')
        const tag = level === 1 ? 'h3' : level === 2 ? 'h4' : 'p'
        return `<${tag} className="font-semibold text-gray-900 mt-4 mb-2">${text}</${tag}>`
      }
      if (/^\*\s+/.test(trimmed) || /^- \s+/.test(trimmed)) {
        const text = trimmed.replace(/^[#\*\-\s]+/, '').replace(/^\*/, '').trim()
        return `<li className="ml-4 text-gray-700">${text}</li>`
      }
      if (/^[0-9]+\.\s+/.test(trimmed)) {
        const text = trimmed.replace(/^[0-9]+\.\s+/, '').trim()
        return `<li className="ml-4 text-gray-700">${text}</li>`
      }
      if (/^>\s+/.test(trimmed)) {
        const text = trimmed.replace(/^>\s+/, '').trim()
        return `<blockquote className="border-l-2 border-gray-200 pl-3 italic text-gray-600 my-2">${text}</blockquote>`
      }
      return `<p className="text-gray-700 mb-2">${trimmed}</p>`
    })
    .filter(Boolean)
    .join('\n')
}

function FormattedAdvisoryResponse({ response }: { response: string }) {
  const html = formatAdvisoryMarkdown(response)
  return (
    <div
      className="mt-3 text-left bg-gray-50 p-4 rounded-lg border"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export default function FarmerAdvisoryPage() {
  const { user } = useAuthStore()
  const { lang } = useI18nStore()
  const { speakTelugu } = useTeluguSpeech()
  const [alerts] = useState<AdvisoryAlert[]>(mockAlerts)
  const [queries, setQueries] = useState<ExpertQuery[]>(mockQueries)
  const [isAskOpen, setIsAskOpen] = useState(false)
  const [queryForm, setQueryForm] = useState({
    question: '',
    category: 'Pest Control',
    details: '',
  })
  const [querySubmitted, setQuerySubmitted] = useState(false)
  const [aiResponse, setAiResponse] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState('Telugu')

  const highAlerts = (Array.isArray(alerts) ? alerts : []).filter((a) => a.severity === 'HIGH').length

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, 'destructive' | 'warning' | 'info'> = {
      HIGH: 'destructive',
      MEDIUM: 'warning',
      LOW: 'info',
    }
    return <Badge variant={variants[severity] || 'secondary'}>{severity}</Badge>
  }

  const getTypeIcon = (type: string) => {
    const icons: Record<string, React.ReactNode> = {
      PEST: <Bug className="h-5 w-5" />,
      WEATHER: <CloudSun className="h-5 w-5" />,
      SOIL: <Sprout className="h-5 w-5" />,
      MARKET: <FileText className="h-5 w-5" />,
    }
    return icons[type] || <Bell className="h-5 w-5" />
  }

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      PEST: 'bg-red-50 text-red-600',
      WEATHER: 'bg-blue-50 text-blue-600',
      SOIL: 'bg-amber-50 text-amber-600',
      MARKET: 'bg-purple-50 text-purple-600',
    }
    return colors[type] || 'bg-gray-50 text-gray-600'
  }

  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speechError, setSpeechError] = useState<string | null>(null)
  const voicesLoadedRef = useRef(false)
  const voicesReadyLatchRef = useRef(false)

  const languageVoices: Record<string, string> = {
    Telugu: 'te-IN',
    Hindi: 'hi-IN',
    English: 'en-IN',
  }

  const isGeminiOverloadError = (status: number, message: string): boolean => {
    if (status === 429 || status === 503) return true
    const lower = message.toLowerCase()
    if (lower.includes('high demand') || lower.includes('overloaded') || lower.includes('rate limit')) {
      return true
    }
    return false
  }

  const readFileAsBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        const result = reader.result
        if (typeof result === 'string') {
          resolve(result)
        } else {
          reject(new Error('Failed to read file'))
        }
      }
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsDataURL(file)
    })

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) {
      setPhotoError('No file selected.')
      setPhotoFile(null)
      setPhotoBase64(null)
      return
    }

    const mime = file.type || ''
    const maxBytes = 10 * 1024 * 1024

    if (!mime.startsWith('image/')) {
      setPhotoError('Only image files (PNG, JPG, etc.) are accepted.')
      setPhotoFile(null)
      setPhotoBase64(null)
      input.value = ''
      return
    }

    if (file.size > maxBytes) {
      setPhotoError('Photo is too large. Maximum size is 10MB.')
      setPhotoFile(null)
      setPhotoBase64(null)
      input.value = ''
      return
    }

    try {
      const base64 = await readFileAsBase64(file)
      setPhotoFile(file)
      setPhotoBase64(base64)
      setPhotoName(file.name)
      setPhotoError(null)
    } catch (err: any) {
      setPhotoError(err?.message || 'Failed to read photo.')
      setPhotoFile(null)
      setPhotoBase64(null)
      input.value = ''
    }
  }

  const resetPhoto = () => {
    setPhotoFile(null)
    setPhotoBase64(null)
    setPhotoName(null)
    setPhotoError(null)
  }

  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoBase64, setPhotoBase64] = useState<string | null>(null)
  const [photoName, setPhotoName] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const photoInputRef = useRef<HTMLInputElement | null>(null)

  const handlePhotoClick = () => {
    const input = photoInputRef.current
    if (!input) return
    input.value = ''
    input.click()
  }

  useEffect(() => {
    return () => {
      if (photoBase64) {
        URL.revokeObjectURL(photoPreviewUrl)
      }
    }
  }, [photoBase64])

  const photoPreviewUrl = photoBase64 ? URL.createObjectURL(photoFile!) : ''

  const removePhoto = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl)
    }
    resetPhoto()
  }

  useEffect(() => {
    if (!querySubmitted) {
      stopSpeech()
      setIsSpeaking(false)
      setSpeechError(null)
    }
  }, [querySubmitted])

  useEffect(() => {
    if (!isAskOpen) {
      stopSpeech()
      setIsSpeaking(false)
      setSpeechError(null)
    }
  }, [isAskOpen])

  const ensureVoices = (): boolean => {
    const synth = window.speechSynthesis
    if (!synth) return false
    const voices = synth.getVoices()
    if ((Array.isArray(voices) ? voices.length : 0) > 0) {
      voicesLoadedRef.current = true
      return true
    }
    if (voicesReadyLatchRef.current) {
      voicesLoadedRef.current = true
      return true
    }
    voicesReadyLatchRef.current = true
    return false
  }

  const pickVoice = (
    synth: SpeechSynthesis,
    preferredLang: string
  ): SpeechSynthesisVoice | null => {
    if (!ensureVoices()) {
      return null
    }
    const voices = synth.getVoices()
    if (!voices || (Array.isArray(voices) ? voices.length : 0) === 0) {
      return null
    }
    const best = (Array.isArray(voices) ? voices : []).find(
      (v) => v.lang && v.lang.toLowerCase().startsWith(preferredLang.toLowerCase())
    )
    return best || null
  }

  const speak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechError('Text-to-speech is not available in this browser.')
      return
    }

    const synth = window.speechSynthesis
    if (!synth || !aiResponse) {
      return
    }

    try {
      synth.cancel()
      setSpeechError(null)

      if (!aiResponse || aiResponse.startsWith('Error:')) {
        setSpeechError('There is no advice to read aloud.')
        return
      }

      const cleanText = stripMarkdown(aiResponse)
      if (!cleanText) {
        setSpeechError('There is no text to read aloud.')
        return
      }

      const utterance = new SpeechSynthesisUtterance(cleanText)
      const preferredLang = getVoiceLanguage(selectedLanguage)
      utterance.lang = preferredLang || 'en-US'

      const chosen = pickVoice(synth, preferredLang)
      if (chosen) {
        utterance.voice = chosen
      } else {
        setSpeechError(
          `No ${selectedLanguage} voice found on this device. Speaking in ${utterance.lang}.`
        )
      }

      utterance.onend = () => {
        setIsSpeaking(false)
        setSpeechError(null)
      }
      utterance.onerror = (evt) => {
        setIsSpeaking(false)
        const reason =
          evt?.error === 'canceled' ? 'Speech was interrupted.' : 'Speech playback failed.'
        setSpeechError(reason)
      }

      synth.speak(utterance)
      setIsSpeaking(true)
    } catch (err: any) {
      setIsSpeaking(false)
      setSpeechError(err?.message || 'Speech playback failed.')
    }
  }

  const stopSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return
    }

    try {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      setSpeechError(null)
    } catch {
      setIsSpeaking(false)
      setSpeechError(null)
    }
  }

  const cancelDialog = () => {
    stopSpeech()
    setIsAskOpen(false)
  }

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel()
        } catch {
          // no-op
        }
      }
    }
  }, [])

  const stripMarkdown = (text: string) => {
    return text
      .replace(/[#*]\s?/g, '')
      .replace(/^-+\s+/gm, '')
      .replace(/^\s*[-*#]+\s+/gm, '')
      .replace(/^\s{2,}/gm, '')
      .trim()
  }

  const getVoiceLanguage = (lang: string): string => {
    return languageVoices[lang] || 'en-IN'
  }

  const handleSubmitQuery = async () => {
    if (!queryForm.question.trim()) return

    setIsSubmitting(true)
    setAiResponse(null)

    const attemptRequest = async (): Promise<{
      ok: boolean
      reply?: string
      status?: number
      message?: string
    }> => {
      const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY
      if (!apiKey) {
        throw new Error('Gemini API key missing in .env.local')
      }

      const languageInstruction =
        selectedLanguage === 'Telugu'
          ? 'You must answer in Telugu using Telugu script.'
          : selectedLanguage === 'Hindi'
          ? 'You must answer in Hindi using Devanagari script.'
          : 'You must answer in simple English.'

      const prompt = `You are an expert agricultural advisor for small-holder farmers.
Category: ${queryForm.category}
Question: ${queryForm.question}
Additional Details: ${queryForm.details || 'None'}
Language instruction: ${languageInstruction}

Use a clean advisory format with short headings and bullet points. Do not output markdown symbols like # or *. Give clear, practical, step-by-step farming advice in the chosen language.

${photoBase64 ? 'A leaf/crop photo is attached. Inspect ONLY what is actually visible in the photo: spots, discoloration, yellowing, wilting, holes, pests, or other visible symptoms. State confidence honestly. If the photo is blurry, dark, cropped badly, or unclear, say so clearly and base your advice on the text details instead of guessing from the photo. Describe what you can see and any limitations.' : ''}

If the farmer can share a photo, include immediate practical steps, low-cost organic options first, any safe chemical option only with a clear warning to consult the local agriculture officer, Rythu Bharosa, or an expert before spraying, and prevention tips for the crop.`

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  ...(photoBase64
                    ? [
                        {
                          inlineData: {
                            mimeType: photoFile && photoFile.type.startsWith('image/') ? photoFile.type : 'image/jpeg',
                            data: photoBase64.includes(',') ? photoBase64.split(',')[1] : photoBase64,
                          },
                        },
                      ]
                    : []),
                ],
              },
            ],
          }),
        }
      )

      const data = await res.json()
      if (!res.ok) {
        const message = data?.error?.message || 'Gemini API request failed'
        const status = res.status
        return {
          ok: false,
          status,
          message,
        }
      }

      const replyText =
        typeof data?.candidates?.[0]?.content?.parts?.[0]?.text === 'string'
          ? data.candidates[0].content.parts[0].text
          : 'No advice generated. Please try again.'

      return {
        ok: true,
        reply: replyText,
      }
    }

    try {
      let first = await attemptRequest()

      if (!first.ok && isGeminiOverloadError(first.status ?? 0, first.message ?? '')) {
        setIsSubmitting(true)
        await new Promise((resolve) => setTimeout(resolve, 1500))
        const retry = await attemptRequest()
        first = retry
      }

      if (first.ok && first.reply) {
        setAiResponse(first.reply)
        setQuerySubmitted(true)
      } else {
        setAiResponse(
          first.message
            ? `Error: ${first.message}`
            : 'Sorry, the advisory service is unavailable right now. Please try again.'
        )
        setQuerySubmitted(true)
      }
    } catch (err: any) {
      setAiResponse(`Error: ${err.message || 'Something went wrong'}`)
      setQuerySubmitted(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold text-gray-900">
            {lang === 'te' ? 'పంట సలహాలు' : 'Crop Advisory'}
          </h1>
          <button
            type="button"
            onClick={() => speakTelugu(
              lang === 'te'
                ? 'వాతావరణ హెచ్చరికలు, పీడక హెచ్చరికలు మరియు నిపుణుల మార్గదర్శకాలు.'
                : 'Weather alerts, pest warnings, and expert guidance.'
            )}
            className="p-1 rounded hover:bg-gray-100 transition-colors"
            aria-label="వినండి"
            title="వినండి"
          >
            <Volume2 className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </button>
        </div>
        <Button
          onClick={() => setIsAskOpen(true)}
          className="bg-farmer-600 hover:bg-farmer-700 text-white"
        >
          <Send className="h-4 w-4 mr-2" />
          {lang === 'te' ? 'నిపుణుడిని అడగండి' : 'Ask an Expert'}
        </Button>
      </div>

      {/* Alert Summary */}
      {highAlerts > 0 && (
        <Card className="bg-gradient-to-r from-red-500 to-red-600 border-0 text-white">
          <CardContent className="p-5">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/20 rounded-xl">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold">
                  {highAlerts} {lang === 'te' ? 'అత్యంత ప్రాధాన్యత వహించే హెచ్చరిక' : 'High Priority Alert'}{highAlerts > 1 ? (lang === 'te' ? 'లు' : 's') : ''}
                </h3>
                <p className="text-red-100 text-sm">
                  {lang === 'te' ? 'మీ ప్రాంతంలో పీడక లేదా వాతావరణ హెచ్చరికలకు తక్షణ చర్య కావాలి.' : 'Immediate action required for pest or weather alerts in your area.'}
                </p>
              </div>
              <Button
                variant="secondary"
                className="ml-auto bg-white text-red-600 hover:bg-red-50"
                size="sm"
              >
                View Alerts
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="alerts" className="space-y-6">
        <TabsList>
          <TabsTrigger value="alerts">{lang === 'te' ? 'హెచ్చరికలు & హెచ్చరికలు' : 'Alerts & Warnings'}</TabsTrigger>
          <TabsTrigger value="weather">{lang === 'te' ? 'వాతావరణ అంచనా' : 'Weather Forecast'}</TabsTrigger>
          <TabsTrigger value="soil">{lang === 'te' ? 'మట్టి నిర్వహణ' : 'Soil Management'}</TabsTrigger>
          <TabsTrigger value="queries">{lang === 'te' ? 'నా ప్రశ్నలు' : 'My Queries'}</TabsTrigger>
        </TabsList>

        {/* Alerts Tab */}
        <TabsContent value="alerts" className="space-y-4">
          {(Array.isArray(alerts) ? alerts : []).map((alert) => (
            <Card
              key={alert.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm"
            >
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl ${getTypeColor(alert.type)}`}>
                    {getTypeIcon(alert.type)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-gray-900">{alert.title}</h3>
                      {getSeverityBadge(alert.severity)}
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed mb-2">
                      {alert.description}
                    </p>
                    {alert.actionRequired && (
                      <div className="flex items-center gap-2 text-sm">
                        <Shield className="h-4 w-4 text-orange-500" />
                        <span className="font-medium text-orange-700">
                          Action: {alert.actionRequired}
                        </span>
                      </div>
                    )}
                    <p className="text-xs text-gray-400 mt-2">
                      {alert.date.toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Weather Tab */}
        <TabsContent value="weather" className="space-y-4">
          <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <CloudSun className="h-5 w-5 text-blue-500" />
                {lang === 'te' ? '5 రోజుల వాతావరణ అంచనా' : '5-Day Weather Forecast'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                {(Array.isArray(weatherForecast) ? weatherForecast : []).map((day, i) => (
                  <div
                    key={day.day}
                    className={`p-4 rounded-xl text-center ${
                      i === 0
                        ? 'bg-blue-50 border-2 border-blue-200'
                        : 'bg-gray-50 border border-gray-100'
                    }`}
                  >
                    <p
                      className={`text-sm font-semibold ${
                        i === 0 ? 'text-blue-700' : 'text-gray-700'
                      }`}
                    >
                      {day.day}
                    </p>
                    <day.icon
                      className={`h-10 w-10 mx-auto my-3 ${
                        day.condition.includes('Rain')
                          ? 'text-blue-500'
                          : 'text-amber-500'
                      }`}
                    />
                    <p className="text-2xl font-bold text-gray-900">{day.temp}</p>
                    <p className="text-xs text-gray-500 mt-1">{day.condition}</p>
                    <div className="flex items-center justify-center gap-1 mt-2">
                      <Droplets className="h-3 w-3 text-blue-400" />
                      <span className="text-xs text-gray-500">{day.humidity}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl text-white">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-white/20 rounded-xl">
                  <Thermometer className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">{lang === 'te' ? 'వ్యవసాయ వాతావరణ సలహా' : 'Farming Weather Tip'}</h3>
                  <p className="text-blue-100 mt-1">
                    {lang === 'te' ? 'రేపు భారీ వర్షం ఉన్నట్లు అంచనా వేసినందున, ఈ రోజు కీటకనాశినులు వేయవద్దు. వర్షం ఆరోగించిన తర్వాత మట్టి పోషణను ఆలస్యం చేసండి.' : 'With heavy rain expected tomorrow, avoid spraying pesticides today. Postpone any planned fertilization until after the rain passes.'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Soil Tab */}
        <TabsContent value="soil" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(Array.isArray(soilTips) ? soilTips : []).map((tip) => (
              <Card
                key={tip.title}
                className="bg-white rounded-xl border border-gray-100 shadow-sm"
              >
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div
                      className={`p-3 rounded-xl ${
                        tip.status === 'good' ? 'bg-green-50' : 'bg-amber-50'
                      }`}
                    >
                      <tip.icon
                        className={`h-5 w-5 ${
                          tip.status === 'good' ? 'text-green-600' : 'text-amber-600'
                        }`}
                      />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wider">
                        {tip.title}
                      </p>
                      <p className="text-xl font-bold text-gray-900 mt-1">{tip.value}</p>
                      <p className="text-sm text-gray-600 mt-2">{tip.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-900">
                {lang === 'te' ? 'మట్టి నిర్వహణ సిఫార్సులు' : 'Soil Management Recommendations'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-green-50 border border-green-100">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-green-800">{lang === 'te' ? 'ప్రస్తుత పద్ధతులను కొనసాగించండి' : 'Continue Current Practices'}</p>
                  <p className="text-sm text-green-700">
                    {lang === 'te' ? 'మీ మట్టి ఆరోగ్య మెట్రిక్స్ మంచి వీటివి. క్రమం తప్పకుండా కంపోస్టింగ్ మరియు మల్చింగ్ షెడ్యూల్స్ నిర్వహించండి.' : 'Your soil health metrics are good. Maintain regular composting and mulching schedules.'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 border border-amber-100">
                <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-800">{lang === 'te' ? 'నైట్రోజన్ స్థాయిలను పెంచండి' : 'Boost Nitrogen Levels'}</p>
                  <p className="text-sm text-amber-700">
                    {lang === 'te' ? 'తర్వాతి పంటల సంచలనం కంటే ముందు ఓర్గానిక్ నైట్రోజన్ సమృద్ధ ఎరువు (నిమ్మ రుగ్డి లేదా ఎముక పూయిలు) వేయండి.' : 'Apply organic nitrogen-rich fertilizer (neem cake or bone meal) before the next planting cycle.'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-50 border border-blue-100">
                <Droplets className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="font-medium text-blue-800">{lang === 'te' ? 'వర్షం ముందస్తు సిద్ధత' : 'Pre-Rain Preparation'}</p>
                  <p className="text-sm text-blue-700">
                    {lang === 'te' ? 'పొల డ్రెయినేజీ సుస్పష్టంగా ఉండేలా చూసుకోండి. భారీ వర్షం సమయంలో మట్టి ఎరోషన్‌ను నిరోధించడానికి మల్చింగ్ వాడాలని పరిగణించండి.' : 'Ensure field drainage is clear. Consider applying mulch to prevent soil erosion during heavy rain.'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Queries Tab */}
        <TabsContent value="queries" className="space-y-4">
          {(Array.isArray(queries) ? queries : []).map((query) => (
            <Card
              key={query.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm"
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <Badge variant={query.status === 'ANSWERED' ? 'success' : 'warning'}>
                    {query.status === 'ANSWERED' ? (lang === 'te' ? 'సమాధానం ఇవ్వబడింది' : 'Answered') : (lang === 'te' ? 'కాయోలు' : 'Pending')}
                  </Badge>
                  <span className="text-xs text-gray-400">
                    {query.createdAt.toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline">{query.category}</Badge>
                </div>
                <p className="font-medium text-gray-900 mb-2">{query.question}</p>
                {query.answer && (
                  <div className="p-4 rounded-xl bg-green-50 border border-green-100 mt-3">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-semibold text-green-700">
                        {lang === 'te' ? 'నిపుణుల సమాధానం' : 'Expert Response'}
                      </span>
                    </div>
                    <p className="text-sm text-green-800 leading-relaxed">{query.answer}</p>
                  </div>
                )}
                {!query.answer && query.status === 'PENDING' && (
                  <div className="flex items-center gap-2 text-sm text-gray-500 mt-3">
                    <Clock className="h-4 w-4" />
                    <span>{lang === 'te' ? 'నిపుణుల సమాధానానికి కాయోలు...' : 'Waiting for expert response...'}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          <Card className="bg-gray-50 border-dashed border-2 border-gray-200">
            <CardContent className="p-8 text-center">
              <FileText className="h-10 w-10 mx-auto text-gray-300 mb-3" />
              <p className="font-medium text-gray-600">
                {lang === 'te' ? 'మీ పంటలపై ప్రశ్న ఉందా?' : 'Have a question about your crops?'}
              </p>
              <p className="text-sm text-gray-500 mt-1 mb-4">
                {lang === 'te' ? 'మా వ్యవసాయ నిపుణుల నుండి వ్యక్తిగతమైన సలహా పొందండి.' : 'Get personalized advice from our agricultural experts.'}
              </p>
              <Button onClick={() => setIsAskOpen(true)} className="bg-farmer-600 hover:bg-farmer-700 text-white">
                <Send className="h-4 w-4 mr-2" />
                Ask an Expert
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Ask Expert Dialog */}
      <Dialog open={isAskOpen} onOpenChange={setIsAskOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto flex flex-col">
          <DialogHeader className="shrink-0">
            <DialogTitle>{lang === 'te' ? 'నిపుణుడిని అడగండి' : 'Ask an Expert'}</DialogTitle>
            <DialogDescription>
              {lang === 'te' ? 'మీ పంట ప్రశ్నను సమర్పించి మా వ్యవసాయ నిపుణుల నుండి వ్యక్తిగతమైన సలహా పొందండి.' : 'Submit your crop query and get personalized advice from our agricultural experts.'}
            </DialogDescription>
          </DialogHeader>

          {querySubmitted ? (
            <div className="flex-1 py-6 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">
                {lang === 'te' ? 'ప్రశ్న సమర్పించబడింది!' : 'Query Submitted!'}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {lang === 'te' ? 'మా నిపుణుల బృందం మీ ప్రశ్నను విచారించి త్వరగా సమాధానం ఇవ్వబడుతుంది.' : 'Our expert team will review your question and respond shortly.'}
              </p>
              {aiResponse && aiResponse.startsWith('Error:') ? (
                <div className="max-h-[55vh] overflow-y-auto pr-2">
                  <p className="text-sm text-red-600">{aiResponse.replace(/^Error:\s*/, '')}</p>
                </div>
              ) : aiResponse && !aiResponse.startsWith('Error:') ? (
                <div className="max-h-[55vh] overflow-y-auto pr-2">
                  <FormattedAdvisoryResponse response={aiResponse} />
                  {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                    <div className="mt-4">
                      {isSpeaking ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={stopSpeech}
                        >
                          <VolumeX className="h-4 w-4 mr-2" />
                          Stop
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={speak}
                        >
                          <Volume2 className="h-4 w-4 mr-2" />
                          Listen
                        </Button>
                      )}
                      {speechError && (
                        <p className="text-sm text-red-600 mt-3">{speechError}</p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-400 mt-3">Pending response...</p>
              )}
            </div>
          ) : (
            <div className="flex flex-col flex-1 pt-4">
              <div className="space-y-4 flex-1 overflow-y-auto">
                <div className="space-y-2">
                  <Label htmlFor="category">{lang === 'te' ? 'వర్గం' : 'Category'}</Label>
                  <div className="flex flex-wrap gap-2">
                    {['Pest Control', 'Soil Health', 'Irrigation', 'Harvesting', 'Fertilizers', 'Other'].map(
                      (cat) => (
                        <button
                          key={cat}
                          onClick={() => setQueryForm({ ...queryForm, category: cat })}
                          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                            queryForm.category === cat
                              ? 'bg-farmer-500 text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {cat}
                        </button>
                      )
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="question">{lang === 'te' ? 'మీ ప్రశ్న' : 'Your Question'}</Label>
                  <Input
                    id="question"
                    value={queryForm.question}
                    onChange={(e) => setQueryForm({ ...queryForm, question: e.target.value })}
                    placeholder={lang === 'te' ? 'ఉదాహరణకు, నేను ఎలా అఫిద్స్‌ను ఓర్గానిక్‌గా నియంత్రించగలను?' : 'e.g., How do I control aphids organically?'}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="details">{lang === 'te' ? 'అదనపు వివరాలు (ఐచ్ఛికం)' : 'Additional Details (Optional)'}</Label>
                  <Textarea
                    id="details"
                    value={queryForm.details}
                    onChange={(e) => setQueryForm({ ...queryForm, details: e.target.value })}
                    placeholder={lang === 'te' ? 'మీ పంట రకం, ప్రాంతం మరియు మీరు గమనించిన ఏజీలను వివరించండి...' : "Describe your crop type, location, and any symptoms you've observed..."}
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="photo">{lang === 'te' ? 'ఫోటోను జోడించండి (ఐచ్ఛికం)' : 'Attach Photo (Optional)'}</Label>
                  {photoError && (
                    <p className="text-sm text-red-600">{photoError}</p>
                  )}
                  <div className="space-y-3">
                    {photoFile ? (
                      <div className="relative inline-block">
                        <div className="border-2 border-gray-200 rounded-xl overflow-hidden w-32 h-32">
                          {photoPreviewUrl ? (
                            <img
                              src={photoPreviewUrl}
                              alt={photoName || 'Attached photo'}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-300 bg-gray-50">
                              <Upload className="h-8 w-8" />
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={removePhoto}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                          title="Remove photo"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <p className="text-sm text-gray-700 mt-2">{photoName}</p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handlePhotoClick}
                          className="mt-1"
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          Change Photo
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handlePhotoClick}
                        className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center hover:border-farmer-300 transition-colors cursor-pointer w-full"
                      >
                        <Upload className="h-8 w-8 mx-auto text-gray-300 mb-2" />
                        <p className="text-sm text-gray-500">Click to upload or drag and drop</p>
                        <p className="text-xs text-gray-400 mt-1">PNG, JPG up to 10MB</p>
                      </button>
                    )}
                    <input
                      ref={photoInputRef}
                      id="photo"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="language">{lang === 'te' ? 'స్పందన భాష' : 'Response Language'}</Label>
                  <div className="flex flex-wrap gap-2">
                    {['Telugu', 'Hindi', 'English'].map((langItem) => (
                      <button
                        key={langItem}
                        type="button"
                        onClick={() => setSelectedLanguage(langItem)}
                        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                          selectedLanguage === langItem
                            ? 'bg-farmer-500 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {langItem}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-4 shrink-0">
                <Button variant="outline" onClick={cancelDialog} className="mt-auto">
                  {lang === 'te' ? 'రద్దు చేయండి' : 'Cancel'}
                </Button>
                <Button
                  onClick={handleSubmitQuery}
                  disabled={!queryForm.question.trim() || isSubmitting}
                  className="bg-farmer-600 hover:bg-farmer-700 text-white"
                >
                  {isSubmitting ? (
                    <>
                      <span className="mr-2">{lang === 'te' ? 'సమర్పించడం...' : 'Submitting...'}</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      {lang === 'te' ? 'ప్రశ్న సమర్పించండి' : 'Submit Query'}
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
