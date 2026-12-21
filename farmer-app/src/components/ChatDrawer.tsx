'use client'

import { useEffect, useState } from 'react'
import { X, Send } from 'lucide-react'

type Msg = { id: string; text: string; sender: 'me' | 'buyer'; at: string }

export default function ChatDrawer({ open, onClose, chatId, title }: { open: boolean; onClose: () => void; chatId: string; title?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')

  useEffect(() => {
    if (!open) return
    try {
      const raw = localStorage.getItem(`freshfarm-chat-${chatId}`)
      if (raw) setMsgs(JSON.parse(raw))
      else setMsgs([])
    } catch {
      setMsgs([])
    }
  }, [open, chatId])

  const persist = (next: Msg[]) => {
    setMsgs(next)
    try {
      localStorage.setItem(`freshfarm-chat-${chatId}`, JSON.stringify(next))
    } catch {
      // Ignore.
    }
  }

  const send = () => {
    const t = text.trim()
    if (!t) return
    const msg: Msg = { id: `m-${Date.now()}`, text: t, sender: 'me', at: new Date().toISOString() }
    persist([...msgs, msg])
    setText('')
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0A2E23] p-4 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold">{title || 'Chat with Buyer'}</h2>
          <button type="button" onClick={onClose} aria-label="Close"><X className="h-5 w-5 text-white/60" /></button>
        </div>
        <div className="mt-3 max-h-64 overflow-y-auto space-y-2">
          {msgs.length === 0 && <p className="text-xs text-white/60">No messages yet.</p>}
          {msgs.map((m) => (
            <div key={m.id} className={`rounded-lg p-2 text-xs ${m.sender === 'me' ? 'bg-emerald-500/20 text-emerald-100' : 'bg-white/5 text-white/80'}`}>
              <p>{m.text}</p>
              <p className="mt-1 text-[9px] text-white/50">{new Date(m.at).toLocaleString()}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Type message..." className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
          <button type="button" onClick={send} className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-bold text-white"><Send className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  )
}