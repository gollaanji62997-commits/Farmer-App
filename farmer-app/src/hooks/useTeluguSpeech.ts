'use client'

import { useCallback } from 'react'

interface UseTeluguSpeechReturn {
  speakTelugu: (text: string) => void
  stop: () => void
  isSpeaking: boolean
  error: string | null
}

export function useTeluguSpeech(): UseTeluguSpeechReturn {
  let isSpeaking = false
  let error: string | null = null

  const stop = useCallback(() => {
    if (typeof window === 'undefined') return
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel()
      }
    } catch {
      // no-op
    }
    isSpeaking = false
    error = null
  }, [])

  const speakTelugu = useCallback(
    (text: string) => {
      if (typeof window === 'undefined') {
        error = 'Speech synthesis is only available in the browser.'
        return
      }

      try {
        const synth = window.speechSynthesis
        if (!synth) {
          error = 'Your browser does not support speech synthesis.'
          return
        }

        synth.cancel()
        isSpeaking = true
        error = null

        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = 'te-IN'
        utterance.rate = 0.9

        const voices = synth.getVoices()
        const teluguVoice = Array.isArray(voices)
          ? voices.find((v) => v.lang && v.lang.startsWith('te'))
          : undefined
        if (teluguVoice) {
          utterance.voice = teluguVoice
        }

        utterance.onend = () => {
          isSpeaking = false
          error = null
        }
        utterance.onerror = () => {
          isSpeaking = false
          error = 'Speech playback failed.'
        }

        synth.speak(utterance)
      } catch (err: any) {
        isSpeaking = false
        error = err?.message || 'Speech playback failed.'
      }
    },
    [],
  )

  return { speakTelugu, stop, isSpeaking, error }
}
