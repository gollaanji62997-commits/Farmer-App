'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bot, Mic, MicOff, Send, X, MessageSquare } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { useI18nStore } from '@/stores/i18n-store'
import { fetchOrdersForFarmer, type RemoteOrder } from '@/lib/orders'
import { fetchMarketplaceCrops } from '@/lib/crops'
import { Product, ProductCategory } from '@/types'
import {
  answerFarmerQuestion,
  getScopedFarmerOrders,
  ASSISTANT_SUGGESTIONS_EN,
  ASSISTANT_SUGGESTIONS_TE,
} from '@/lib/farmer-assistant'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
}

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  isFinal: boolean
  0: SpeechRecognitionAlternativeLike
  length: number
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: {
    length: number
    [index: number]: SpeechRecognitionResultLike
  }
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

export default function FarmerAssistant() {
  const lang = useI18nStore((s) => s.lang)
  const user = useAuthStore((s) => s.user)
  const [orders, setOrders] = useState<RemoteOrder[]>([])
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [listening, setListening] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  const suggestions = lang === 'te' ? ASSISTANT_SUGGESTIONS_TE : ASSISTANT_SUGGESTIONS_EN

  useEffect(() => {
    let active = true
    const load = async () => {
      if (!user?.id) {
        setOrders([])
        setProducts([])
        return
      }
      try {
        const [orderList, crops] = await Promise.all([
          fetchOrdersForFarmer(user.id),
          fetchMarketplaceCrops(),
        ])
        if (!active) return
        setOrders(orderList)
        setProducts(
          crops
            .filter((c) => c.farmer_id === user.id)
            .map((c) => ({
              id: String(c.id),
              name: c.crop_name,
              description: c.category || '',
              category: 'OTHER' as ProductCategory,
              price: Number(c.price_per_kg) || 0,
              quantityStock: Number(c.quantity_kg) || 0,
              unit: 'kg',
              images: c.image_url ? [c.image_url] : [],
              farmerId: c.farmer_id || user.id,
              isOrganic: false,
              isAvailable: true,
              rating: 0,
              totalReviews: 0,
              createdAt: new Date(c.created_at),
              updatedAt: new Date(),
            })),
        )
      } catch (err) {
        console.error('Farmer assistant data load error:', err)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [user?.id])

  useEffect(() => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text:
          lang === 'te'
            ? 'నమస్తే! నేను మీ రైతు సహాయకుడిని. ఆర్డర్లు, రాబడి, ఉత్పత్తులు లేదా మండి ధరల గురించి అడగండి.'
            : 'Hello! I am your farmer assistant. Ask me about orders, revenue, products or mandi prices.',
      },
    ])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, open])

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore
    }
    setListening(false)
  }, [])

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort()
      } catch {
        // ignore
      }
    }
  }, [])

  const ask = useCallback(
    (raw: string) => {
      const question = raw.trim()
      if (!question) return
      const farmerIds = user?.id ? [user.id] : []
      const scopedOrders = getScopedFarmerOrders(orders, farmerIds)
      const answer = answerFarmerQuestion(question, {
        orders: scopedOrders,
        products,
        farmerIds,
        lang,
      })
      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-u`, role: 'user', text: question },
        { id: `${Date.now()}-a`, role: 'assistant', text: answer },
      ])
      setInput('')
    },
    [orders, products, lang, user?.id],
  )

  const startListening = useCallback(() => {
    if (listening) {
      stopListening()
      return
    }
    setVoiceError(null)
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor
      webkitSpeechRecognition?: SpeechRecognitionConstructor
    }
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!RecognitionCtor) {
      setVoiceError(
        lang === 'te'
          ? 'ఈ బ్రౌజర్ వాయిస్ గుర్తింపును మద్దతు ఇవ్వదు. దయచేసి టైప్ చేయండి.'
          : 'This browser does not support voice input. Please type your question.',
      )
      return
    }
    try {
      const recognition = new RecognitionCtor()
      recognition.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      recognition.continuous = false
      recognition.interimResults = false
      recognition.onresult = (event) => {
        let transcript = ''
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i]
          if (result.isFinal) transcript += result[0]?.transcript ?? ''
        }
        if (transcript.trim()) ask(transcript)
      }
      recognition.onerror = (event) => {
        setListening(false)
        const err = event?.error || ''
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          setVoiceError(
            lang === 'te'
              ? 'మైక్రోఫోన్ అనుమతి లేదు. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతించండి.'
              : 'Microphone permission denied. Allow it in browser settings.',
          )
        } else if (err !== 'aborted') {
          setVoiceError(
            lang === 'te'
              ? 'వాయిస్ వినపడలేదు. మళ్లీ ప్రయత్నించండి.'
              : 'Voice input failed. Please try again or type your question.',
          )
        }
      }
      recognition.onend = () => setListening(false)
      recognitionRef.current = recognition
      recognition.start()
      setListening(true)
    } catch {
      setListening(false)
      setVoiceError(
        lang === 'te'
          ? 'వాయిస్ సేవ ప్రారంభించలేకపోయాం. టైప్ చేయండి.'
          : 'Could not start voice input. Please type your question.',
      )
    }
  }, [listening, lang, ask, stopListening])

  const closeDrawer = useCallback(() => {
    stopListening()
    setOpen(false)
  }, [stopListening])

  const visibleMessages = useMemo(
    () =>
      messages.length > 0
        ? messages
        : [
            {
              id: 'welcome-empty',
              role: 'assistant' as const,
              text:
                lang === 'te'
                  ? 'నమస్తే! మీ ప్రశ్నను అడగండి.'
                  : 'Hello! Ask me a question.',
            },
          ],
    [messages, lang],
  )

  return (
    <>
      {/* Floating trigger button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={lang === 'te' ? 'రైతు సహాయకుడిని తెరవండి' : 'Open farmer assistant'}
        title={lang === 'te' ? 'రైతు సహాయకుడు' : 'Farmer Assistant'}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white shadow-lg shadow-green-600/30 transition-transform hover:scale-105 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-offset-2"
      >
        <MessageSquare className="h-6 w-6" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-label={lang === 'te' ? 'రైతు సహాయకుడు' : 'Farmer Assistant'}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-green-700 to-emerald-600 px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-white/15 p-2">
                  <Bot className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold">
                    {lang === 'te' ? 'రైతు సహాయకుడు' : 'Farmer Assistant'}
                  </p>
                  <p className="text-[11px] text-green-100">
                    {lang === 'te' ? 'తెలుగు / English మద్దతు' : 'Telugu / English support'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close'}
                className="rounded-lg p-1.5 hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
              {visibleMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-green-600 text-white rounded-br-sm'
                        : 'bg-white text-slate-800 ring-1 ring-slate-200 rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 bg-white p-3 space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ask(s)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-800"
                  >
                    {s}
                  </button>
                ))}
              </div>

              {voiceError && <p className="text-xs text-red-600">{voiceError}</p>}
              {listening && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-green-700">
                  <Mic className="h-3.5 w-3.5 animate-pulse" />
                  {lang === 'te' ? 'వింటున్నాం... మాట్లాడండి' : 'Listening... speak now'}
                </p>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  ask(input)
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    lang === 'te' ? 'మీ ప్రశ్నను టైప్ చేయండి...' : 'Type your question...'
                  }
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                  aria-label={lang === 'te' ? 'ప్రశ్న' : 'Question'}
                />
                <button
                  type="button"
                  onClick={startListening}
                  aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    listening
                      ? 'border-red-200 bg-red-50 text-red-600'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label={lang === 'te' ? 'పంపండి' : 'Send'}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-600 text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
