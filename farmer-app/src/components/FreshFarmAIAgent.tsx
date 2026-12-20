'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useLanguageStore, getSavedLanguage } from '@/stores/useLanguageStore'
import { LANGUAGES, type LanguageCode } from '@/lib/translations'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MessageCircle, Mic, MicOff, Volume2, VolumeX, X, Bot, Send } from 'lucide-react'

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

type QuickChip = { te: string; en: string; hi: string }

const QUICK_CHIPS: QuickChip[] = [
  { te: 'పంట ఎక్కడ అమ్మాలి?', en: 'Where to sell crop?', hi: 'फसल कहाँ बेचें?' },
  { te: 'ఆకు రోగం ఎలా స్కాన్ చేయాలి?', en: 'How to scan leaf disease?', hi: 'पत्ती रोग कैसे स्कैन करें?' },
  { te: 'మండి ధరలు ఎలా చూడాలి?', en: 'How to check mandi prices?', hi: 'मंडी भाव कैसे देखें?' },
  { te: 'ట్రాన్స్‌పోర్ట్ ఎలా బుక్ చేయాలి?', en: 'How to book transport?', hi: 'ट्रांसपोर्ट कैसे बुक करें?' },
]

function chipLabel(chip: QuickChip, lang: LanguageCode): string {
  if (lang === 'te') return chip.te
  if (lang === 'hi') return chip.hi
  return chip.en
}

interface ActionButton {
  label: string
  route: string
}

export default function FreshFarmAIAgent() {
  const router = useRouter()
  const pathname = usePathname()
  const storeLang = useLanguageStore((s) => s.lang)
  const [open, setOpen] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>(() => getSavedLanguage())
  const [input, setInput] = useState('')
  const [reply, setReply] = useState('')
  const [actionButton, setActionButton] = useState<ActionButton | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [listening, setListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speechError, setSpeechError] = useState<string | null>(null)

  const recognitionRef = useRef<any>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    if (storeLang) setSelectedLanguage(storeLang)
  }, [storeLang])

  const stopSpeech = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis?.cancel()
    } catch {
      // no-op
    }
    setIsSpeaking(false)
  }, [])

  const speakText = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechError('Text-to-speech is not available.')
      return
    }
    const synth = window.speechSynthesis
    const clean = text.trim()
    if (!clean) return
    try {
      synth.cancel()
      setSpeechError(null)
      const utterance = new SpeechSynthesisUtterance(clean)
      const preferredLang = VOICE_LOCALE[selectedLanguage] || 'en-IN'
      utterance.lang = preferredLang
      const voices = synth.getVoices()
      const chosen = voices.find((v) => v.lang?.toLowerCase().startsWith(preferredLang.toLowerCase()))
      if (chosen) utterance.voice = chosen
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => {
        setIsSpeaking(false)
        setSpeechError('Speech playback failed.')
      }
      synth.speak(utterance)
      setIsSpeaking(true)
    } catch (err: unknown) {
      setIsSpeaking(false)
      setSpeechError((err as { message?: string })?.message || 'Speech playback failed.')
    }
  }, [selectedLanguage])

  const askAgent = useCallback(
    async (question: string) => {
      const q = question.trim()
      if (!q) return
      setLoading(true)
      setError(null)
      setReply('')
      setActionButton(null)
      stopSpeech()
      try {
        const res = await fetch('/api/ai-agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: q, language: selectedLanguage }),
        })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.success) {
          setError(data?.message || 'Help service failed.')
          return
        }
        setReply(data.reply || '')
        setActionButton(data.actionButton || null)
        if (data.reply) {
          setTimeout(() => speakText(data.reply), 100)
        }
      } catch (err: unknown) {
        setError((err as { message?: string })?.message || 'Something went wrong.')
      } finally {
        setLoading(false)
      }
    },
    [selectedLanguage, stopSpeech, speakText],
  )

  const startListening = useCallback(() => {
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      setError('Voice input is not supported in this browser.')
      return
    }
    try {
      const recognition = new SR()
      recognition.lang = VOICE_LOCALE[selectedLanguage] || 'en-IN'
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      recognition.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || ''
        setInput(transcript)
        if (transcript) askAgent(transcript)
      }
      recognition.onerror = () => {
        setListening(false)
        setError('Voice input failed. Please try again.')
      }
      recognition.onend = () => setListening(false)
      recognitionRef.current = recognition
      recognition.start()
      setListening(true)
    } catch {
      setListening(false)
      setError('Could not start voice input.')
    }
  }, [selectedLanguage, askAgent])

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop()
    } catch {
      // no-op
    }
    setListening(false)
  }, [])

  // Cleanup on unmount / close.
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopSpeech()
      try {
        recognitionRef.current?.stop()
      } catch {
        // no-op
      }
    }
  }, [stopSpeech])

  useEffect(() => {
    if (!open) {
      stopSpeech()
      try {
        recognitionRef.current?.stop()
      } catch {
        // no-op
      }
      setListening(false)
    }
  }, [open, stopSpeech])

  // Hide on admin and login routes.
  if (pathname?.startsWith('/admin') || pathname?.startsWith('/login')) return null

  const title = selectedLanguage === 'te' ? 'FreshFarm AI సాయం' : selectedLanguage === 'hi' ? 'FreshFarm AI सहायक' : 'FreshFarm AI Helper'

  return (
    <>
      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-amber-500 px-4 py-4 text-white shadow-2xl shadow-emerald-400/60 ring-4 ring-white/70 transition-transform hover:scale-110 md:bottom-6 md:right-6"
        aria-label="AI Helper"
      >
        <Bot className="h-6 w-6" />
        <span className="text-xs font-extrabold">AI Helper</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40">
          <Card className="w-full max-w-md rounded-t-2xl border-0 shadow-2xl">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Bot className="h-5 w-5 text-emerald-600" />
                  {title}
                </CardTitle>
                <Button type="button" variant="ghost" size="icon" onClick={() => setOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Language selector */}
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setSelectedLanguage(lang.code)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                      selectedLanguage === lang.code ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {lang.nativeName}
                  </button>
                ))}
              </div>

              {/* Quick chips */}
              <div className="flex flex-wrap gap-2">
                {QUICK_CHIPS.map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => askAgent(chipLabel(chip, selectedLanguage))}
                    className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                  >
                    {chipLabel(chip, selectedLanguage)}
                  </button>
                ))}
              </div>

              {/* Input + voice */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={selectedLanguage === 'te' ? 'మీ ప్రశ్న టైప్ చేయండి...' : selectedLanguage === 'hi' ? 'अपना सवाल लिखें...' : 'Type your question...'}
                  className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={listening ? stopListening : startListening}
                  aria-label="Voice input"
                >
                  {listening ? <MicOff className="h-4 w-4 text-red-600" /> : <Mic className="h-4 w-4" />}
                </Button>
                <Button type="button" size="icon" onClick={() => askAgent(input)} disabled={loading || !input.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>

              {loading && <p className="text-xs text-gray-500">Thinking...</p>}
              {error && <p className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-600">{error}</p>}

              {reply && (
                <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                  <p className="text-sm text-gray-800">{reply}</p>
                  {actionButton && (
                    <Button
                      type="button"
                      className="w-full rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                      onClick={() => {
                        setOpen(false)
                        router.push(actionButton.route)
                      }}
                    >
                      {actionButton.label}
                    </Button>
                  )}
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => speakText(reply)} disabled={isSpeaking}>
                      <Volume2 className="mr-2 h-4 w-4" />
                      ▶ Start
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={stopSpeech} disabled={!isSpeaking}>
                      <VolumeX className="mr-2 h-4 w-4" />
                      ■ Stop
                    </Button>
                  </div>
                  {speechError && <p className="text-xs text-red-600">{speechError}</p>}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  )
}
