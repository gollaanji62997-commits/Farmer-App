'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, MessageCircle } from 'lucide-react'
import OrderChatDrawer from '@/components/OrderChatDrawer'

type Lang = 'te' | 'en'

type ChatMessage = {
  id: string
  senderRole: 'farmer' | 'buyer'
  text?: string
  audioDataUrl?: string
  audioDuration?: number
  timestamp: string
}

type Thread = {
  orderId: string
  cropName: string
  counterpartyName: string
  counterpartyPhone?: string
  userRole: 'farmer' | 'buyer'
  messages: ChatMessage[]
}

const STORAGE_KEY = 'ff_voice_chats'

const SEED: Thread[] = [
  {
    orderId: 'FF-2026-1042',
    cropName: 'Tomato',
    counterpartyName: 'Sita Devi',
    counterpartyPhone: '9876543210',
    userRole: 'farmer',
    messages: [
      { id: 'm1', senderRole: 'buyer', text: 'నాణ్యత ఫోటో పంపండి', timestamp: new Date(Date.now() - 3600000).toISOString() },
      { id: 'm2', senderRole: 'farmer', text: 'సరుకు రెడీగా ఉంది', timestamp: new Date(Date.now() - 1800000).toISOString() },
    ],
  },
  {
    orderId: 'FF-2026-1043',
    cropName: 'Onion',
    counterpartyName: 'Ravi Kumar',
    counterpartyPhone: '9123456789',
    userRole: 'farmer',
    messages: [
      { id: 'm3', senderRole: 'buyer', text: 'రేపు పికప్', timestamp: new Date(Date.now() - 7200000).toISOString() },
    ],
  },
]

export default function ChatPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [threads, setThreads] = useState<Thread[]>([])
  const [openThread, setOpenThread] = useState<Thread | null>(null)

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setThreads(parsed as Thread[])
          return
        }
      }
    } catch {
      // ignore
    }
    setThreads(SEED)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED))
    } catch {
      // ignore
    }
  }, [])

  // refresh threads when drawer closes
  const refresh = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setThreads(JSON.parse(raw) as Thread[])
    } catch {
      // ignore
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-gray-900">
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3 max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="text-sm font-extrabold text-gray-900">Voice Chat Inbox</p>
            <p className="text-[10px] text-gray-500">వాయిస్ చాట్</p>
          </div>
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
            className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
          >
            {lang === 'te' ? 'EN' : 'TE'}
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-3">
        {threads.map((th) => {
          const last = th.messages[th.messages.length - 1]
          return (
            <button
              key={th.orderId}
              type="button"
              onClick={() => setOpenThread(th)}
              className="w-full rounded-2xl bg-white p-4 shadow-sm border border-gray-100 text-left"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A34A] text-white">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-extrabold text-gray-900">{th.cropName} • {th.orderId}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {th.counterpartyName} — {last ? (last.text || '🎤 Voice note') : t('సందేశాలు లేవు', 'No messages')}
                  </p>
                </div>
              </div>
            </button>
          )
        })}
        {threads.length === 0 && (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
            {t('చాట్స్ లేవు.', 'No chats.')}
          </div>
        )}
      </main>

      {openThread && (
        <OrderChatDrawer
          isOpen={true}
          onClose={() => { setOpenThread(null); refresh() }}
          orderId={openThread.orderId}
          cropName={openThread.cropName}
          counterpartyName={openThread.counterpartyName}
          counterpartyPhone={openThread.counterpartyPhone}
          userRole={openThread.userRole}
        />
      )}
    </div>
  )
}

function ArrowLeftIcon() {
  // inline to avoid import name clash
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  )
}