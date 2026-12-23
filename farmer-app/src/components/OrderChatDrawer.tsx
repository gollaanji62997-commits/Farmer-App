'use client'

import { useEffect, useRef, useState } from 'react'
import { X, Mic, Send, Phone, Volume2, Play, Pause } from 'lucide-react'

type Lang = 'te' | 'en'
type Role = 'farmer' | 'buyer'

type ChatMessage = {
  id: string
  senderRole: Role
  text?: string
  audioDataUrl?: string
  audioDuration?: number
  timestamp: string
}

type Thread = {
  orderId: string
  cropName: string
  counterpartyName: string
  messages: ChatMessage[]
}

const STORAGE_KEY = 'ff_voice_chats'
const MAX_SECONDS = 60

const FARMER_CHIPS = ['సరుకు రెడీగా ఉంది', 'ఎప్పుడు వస్తారు?', 'చివరి ధర ఇదే', 'నా లొకేషన్ పంపుతా']
const BUYER_CHIPS = ['నాణ్యత ఫోటో పంపండి', 'రేపు పికప్', 'ఓకే, డీల్ ఫిక్స్', 'ధర కొంచెం తగ్గించండి']

export type OrderChatDrawerProps = {
  isOpen: boolean
  onClose: () => void
  orderId: string
  cropName?: string
  counterpartyName?: string
  counterpartyPhone?: string
  userRole: Role
}

export default function OrderChatDrawer({
  isOpen,
  onClose,
  orderId,
  cropName,
  counterpartyName,
  counterpartyPhone,
  userRole,
}: OrderChatDrawerProps) {
  const [lang, setLang] = useState<Lang>('te')
  const [thread, setThread] = useState<Thread | null>(null)
  const [text, setText] = useState('')
  const [recording, setRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const [supported, setSupported] = useState(true)
  const [micError, setMicError] = useState('')

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<any>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') {
      setSupported(false)
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      const list: Thread[] = raw ? JSON.parse(raw) : []
      let existing = list.find((th) => th.orderId === orderId)
      if (!existing) {
        existing = {
          orderId,
          cropName: cropName || 'Crop',
          counterpartyName: counterpartyName || 'Counterparty',
          messages: [],
        }
        list.push(existing)
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
        } catch {
          // ignore
        }
      }
      setThread(existing)
    } catch {
      setThread({ orderId, cropName: cropName || 'Crop', counterpartyName: counterpartyName || 'Counterparty', messages: [] })
    }
  }, [isOpen, orderId, cropName, counterpartyName])

  const persistThread = (next: Thread) => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      const list: Thread[] = raw ? JSON.parse(raw) : []
      const idx = list.findIndex((th) => th.orderId === orderId)
      if (idx >= 0) list[idx] = next
      else list.push(next)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
    } catch {
      // ignore
    }
    setThread(next)
  }

  const sendMessage = (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    if (!thread) return
    const newMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      timestamp: new Date().toISOString(),
      ...msg,
    }
    const next: Thread = { ...thread, messages: [...thread.messages, newMsg] }
    persistThread(next)
  }

  const handleSendText = () => {
    const trimmed = text.trim()
    if (!trimmed) return
    sendMessage({ senderRole: userRole, text: trimmed })
    setText('')
  }

  const handleChip = (chip: string) => {
    sendMessage({ senderRole: userRole, text: chip })
  }

  const startRecording = async () => {
    setMicError('')
    if (!supported) {
      setMicError(t('ఈ బ్రౌజర్ వాయిస్ రికార్డింగ్ సపోర్ట్ చేయదు.', 'This browser does not support voice recording.'))
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunksRef.current = []
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        const reader = new FileReader()
        reader.onload = () => {
          const dataUrl = String(reader.result || '')
          // size check: base64 length proxy
          if (dataUrl.length > 4 * 1024 * 1024) {
            setMicError(t('వాయిస్ నోట్ చాలా పెద్దది.', 'Voice note too large.'))
            return
          }
          sendMessage({ senderRole: userRole, audioDataUrl: dataUrl, audioDuration: recordSeconds })
        }
        reader.readAsDataURL(blob)
        stream.getTracks().forEach((tr) => tr.stop())
      }
      mediaRecorderRef.current = mr
      mr.start()
      setRecording(true)
      setRecordSeconds(0)
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => {
          if (s + 1 >= MAX_SECONDS) {
            stopRecording()
            return s + 1
          }
          return s + 1
        })
      }, 1000)
    } catch {
      setMicError(t('మైక్రోఫోన్ అనుమతి లేదు.', 'Microphone permission denied.'))
    }
  }

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
    try {
      mediaRecorderRef.current?.stop()
    } catch {
      // ignore
    }
    setRecording(false)
  }

  const cancelRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
    chunksRef.current = []
    try {
      mediaRecorderRef.current?.stop()
    } catch {
      // ignore
    }
    setRecording(false)
    setRecordSeconds(0)
  }

  const togglePlay = (msg: ChatMessage) => {
    if (!msg.audioDataUrl) return
    if (playingId === msg.id) {
      audioRef.current?.pause()
      setPlayingId(null)
      return
    }
    if (audioRef.current) {
      audioRef.current.src = msg.audioDataUrl
      audioRef.current.play().catch(() => {})
      setPlayingId(msg.id)
      audioRef.current.onended = () => setPlayingId(null)
    }
  }

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      window.speechSynthesis.speak(u)
    } catch {
      // ignore
    }
  }

  if (!isOpen) return null

  const chips = userRole === 'farmer' ? FARMER_CHIPS : BUYER_CHIPS

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <div>
            <p className="text-sm font-extrabold text-gray-900">{thread?.cropName || cropName}</p>
            <p className="text-[10px] text-gray-500">{thread?.counterpartyName || counterpartyName} • {orderId}</p>
          </div>
          <div className="flex items-center gap-2">
            {counterpartyPhone && (
              <a
                href={`tel:${counterpartyPhone}`}
                className="h-9 w-9 inline-flex items-center justify-center rounded-full bg-[#2563EB] text-white"
                aria-label="Call"
              >
                <Phone className="h-4 w-4" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
              className="h-9 px-3 rounded-full border border-gray-200 text-xs font-bold text-gray-700"
            >
              {lang === 'te' ? 'EN' : 'TE'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-gray-200"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4F7F5]">
          {(thread?.messages || []).map((m) => {
            const isMine = m.senderRole === userRole
            const bubbleColor = m.senderRole === 'farmer' ? 'bg-emerald-100 text-emerald-900' : 'bg-blue-100 text-blue-900'
            const align = isMine ? 'items-end' : 'items-start'
            return (
              <div key={m.id} className={`flex flex-col ${align}`}>
                <div className={`max-w-[80%] rounded-2xl px-3 py-2 ${bubbleColor}`}>
                  {m.text && (
                    <div className="flex items-start gap-2">
                      <p className="text-sm whitespace-pre-line">{m.text}</p>
                      {m.senderRole !== userRole && (
                        <button
                          type="button"
                          onClick={() => speakText(m.text || '')}
                          className="shrink-0 inline-flex items-center justify-center h-7 w-7 rounded-full bg-white/60"
                          aria-label="Listen"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                  {m.audioDataUrl && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => togglePlay(m)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-full bg-white/60"
                      >
                        {playingId === m.id ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                      <span className="text-xs font-bold">🎤 {m.audioDuration || 0}s</span>
                    </div>
                  )}
                  <p className="text-[9px] text-gray-500 mt-1">
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            )
          })}
          {(!thread || thread.messages.length === 0) && (
            <p className="text-center text-xs text-gray-400 mt-10">{t('సందేశాలు లేవు.', 'No messages yet.')}</p>
          )}
        </div>

        <audio ref={audioRef} className="hidden" />

        {/* Chips */}
        <div className="px-3 py-2 border-t border-gray-100 bg-white">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {chips.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleChip(c)}
                className="shrink-0 px-3 py-1.5 rounded-full bg-gray-100 text-xs font-bold text-gray-700"
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Input bar */}
        <div className="px-3 py-3 border-t border-gray-100 bg-white space-y-2">
          {micError && <p className="text-xs text-red-600">{micError}</p>}
          {recording ? (
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-red-600">🔴 {recordSeconds.toString().padStart(2, '0')}s Recording...</span>
              <button type="button" onClick={cancelRecording} className="h-10 px-3 rounded-full border border-gray-200 text-xs font-bold">
                {t('రద్దు', 'Cancel')}
              </button>
              <button type="button" onClick={stopRecording} className="h-10 px-3 rounded-full bg-[#16A34A] text-white text-xs font-bold">
                {t('పంపు', 'Send Voice Note')}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={startRecording}
                className="h-11 w-11 rounded-full bg-[#16A34A] text-white inline-flex items-center justify-center shrink-0"
                aria-label="Record"
              >
                <Mic className="h-5 w-5" />
              </button>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSendText() }}
                placeholder={t('సందేశం టైప్ చేయండి...', 'Type a message...')}
                className="flex-1 h-11 rounded-full border border-gray-200 px-4 text-gray-900"
              />
              <button
                type="button"
                onClick={handleSendText}
                className="h-11 w-11 rounded-full bg-[#2563EB] text-white inline-flex items-center justify-center shrink-0"
                aria-label="Send"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          )}
          {!supported && (
            <p className="text-[10px] text-amber-600">
              {t('వాయిస్ రికార్డింగ్ సపోర్ట్ లేదు. టెక్స్ట్/చిప్స్ వాడండి.', 'Voice recording not supported. Use text/chips.')}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}