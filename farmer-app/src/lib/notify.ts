'use client'

import { useToastStore, ToastType } from '@/stores/toast-store'

export function playChime(): void {
  if (typeof window === 'undefined') return
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const notes = [880, 1174.66]
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const start = now + idx * 0.14
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.32)
    })
    window.setTimeout(() => {
      ctx.close().catch(() => {})
    }, 1200)
  } catch {
    // Audio is optional; ignore failures.
  }
}

export function notify(title: string, description?: string, type: ToastType = 'success'): void {
  playChime()
  useToastStore.getState().pushToast({ title, description, type })
}
