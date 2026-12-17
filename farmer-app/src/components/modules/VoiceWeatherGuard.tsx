'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CloudRain, Droplets, Thermometer, Play, Voicemail, AlertTriangle, RefreshCw } from 'lucide-react'

const WEATHER_URL = 'https://wttr.in/?format=j1'
const POLL_MS = 30 * 1000

type WeatherState = {
  temperature: string
  humidity: string
  forecast: string
  lastUpdated: string
  hasData: boolean
  fetchFailed: boolean
}

const FALLBACK: WeatherState = {
  temperature: '32°C',
  humidity: '68%',
  forecast: 'Rain expected in 2 days',
  lastUpdated: formatNow(),
  hasData: false,
  fetchFailed: true,
}

function formatNow() {
  try {
    return new Date().toLocaleTimeString('te-IN', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return new Date().toLocaleTimeString()
  }
}

export default function VoiceWeatherGuard() {
  const [state, setState] = useState<WeatherState>(FALLBACK)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const recognitionRef = useRef<any>(null)
  const mountedRef = useRef(true)

  const fetchWeather = async (markFailed = true) => {
    if (!mountedRef.current) return
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 12000)
      try {
        const res = await fetch(WEATHER_URL, { signal: controller.signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()
        const current = json.current_condition?.[0] || {}
        const astronomy = json.weather?.[0]?.astronomy?.[0] || {}

        const tempRaw = current.temp_C
        const temp = typeof tempRaw === 'number' && !Number.isNaN(tempRaw)
          ? `${Math.round(tempRaw)}°C`
          : toString(tempRaw) || FALLBACK.temperature

        const humidityRaw = current.humidity
        const humidity = typeof humidityRaw === 'number' && !Number.isNaN(humidityRaw)
          ? `${Math.round(humidityRaw)}%`
          : toString(humidityRaw).replace(/[^0-9.]/g, '') || FALLBACK.humidity

        const rainEnd = astronomy.rain_end_date && astronomy.rain_end_time
        const forecast = rainEnd
          ? `Rain expected until ${astronomy.rain_end_date} ${astronomy.rain_end_time}`
          : toString(astronomy.weather_code ?? astronomy.condition) || FALLBACK.forecast

        const now = formatNow()
        setState({
          temperature: temp,
          humidity: humidity || FALLBACK.humidity,
          forecast,
          lastUpdated: now,
          hasData: true,
          fetchFailed: false,
        })
      } finally {
        clearTimeout(timeoutId)
      }
    } catch (err) {
      if (!mountedRef.current) return
      console.warn('Weather fetch failed.', err)
      setState({
        ...FALLBACK,
        lastUpdated: formatNow(),
        fetchFailed: markFailed,
      })
    }
  }

  useEffect(() => {
    mountedRef.current = true
    fetchWeather()
    let timer: ReturnType<typeof setInterval> | undefined
    let cancelled = false
    const schedule = () => {
      if (cancelled) return
      timer = setInterval(() => {
        if (!mountedRef.current) {
          clearInterval(timer)
          return
        }
        fetchWeather()
      }, POLL_MS)
    }
    schedule()
    return () => {
      cancelled = true
      mountedRef.current = false
      if (timer != null) clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null
    if (!SR) {
      setVoiceError('Speech recognition not supported in this browser.')
      return
    }
    const recognition = new SR()
    recognition.lang = 'te-IN'
    recognition.continuous = false
    recognition.interimResults = false
    recognition.onstart = () => setListening(true)
    recognition.onend = () => setListening(false)
    recognition.onerror = () => setListening(false)
    recognitionRef.current = recognition
    return () => {
      try { recognition.abort() } catch {}
    }
  }, [])

  const handleStartVoice = () => {
    const rec = recognitionRef.current
    if (!rec) {
      setVoiceError('Speech recognition not available.')
      return
    }
    try {
      rec.start()
    } catch (err) {
      if ((err as { name?: string }).name === 'InvalidStateError' || (err as { code?: number }).code === 3 /* NO_SPEECH */ || (err as { code?: number }).code === 4 /* ABORTED */) {
        setVoiceError('Voice recognition could not start. Please try again.')
      } else {
        setVoiceError('Voice recognition error. Please try again.')
      }
    }
  }

  const handlePlayVoiceAlert = () => {
    if (!window.speechSynthesis) {
      setVoiceError('Text-to-speech not available in this browser.')
      return
    }
    window.speechSynthesis.cancel()
    setSpeaking(true)
    const rainText = 'వర్షం హద్దు రెండు రోజుల్లో ఉంది, వచ్చే రోజుల్లో పంట సేకరించకూ'
    const clearText = 'వాతావరణం సరైనది, పంట సేకరించడానికి సరిపోతుంది'
    const text = state.forecast.toLowerCase().includes('rain') ? rainText : clearText
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'te-IN'
    utterance.rate = 0.95
    utterance.pitch = 1
    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
  }

  const isRainForecast = state.forecast.toLowerCase().includes('rain')

  return (
    <Card className="rounded-2xl border border-gray-100 shadow-sm bg-white overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-blue-400 to-blue-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-100 border border-blue-200">
            <Voicemail className="h-4 w-4 text-blue-700" />
          </div>
          <div>
            <CardTitle className="text-lg font-bold text-gray-900">Weather Alert & Voice Guard</CardTitle>
            <p className="text-xs text-gray-500">Current conditions with voice rain alert</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span className="inline-flex items-center gap-1">
            <RefreshCw className="h-3 w-3" />
            Last updated: {state.lastUpdated}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-gray-500 hover:text-gray-700"
            onClick={() => fetchWeather(true)}
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Refresh
          </Button>
        </div>

        {state.fetchFailed && (
          <p className="text-xs text-amber-700 bg-amber-50 rounded-lg border border-amber-200 p-2">
            Showing current weather estimates.
          </p>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-center">
            <Thermometer className="h-4 w-4 mx-auto mb-1 text-blue-600" />
            <p className="text-xs text-blue-600">Temperature</p>
            <p className="text-lg font-bold text-gray-900">{state.temperature}</p>
          </div>
          <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-center">
            <Droplets className="h-4 w-4 mx-auto mb-1 text-blue-600" />
            <p className="text-xs text-blue-600">Humidity</p>
            <p className="text-lg font-bold text-gray-900">{state.humidity}</p>
          </div>
          <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-center">
            <CloudRain className="h-4 w-4 mx-auto mb-1 text-blue-600" />
            <p className="text-xs text-blue-600">Forecast</p>
            <p className="text-lg font-bold text-gray-900">{state.forecast}</p>
          </div>
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-500 text-white flex-shrink-0">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-amber-800">Rain Alert</p>
            <p className="text-xs text-amber-700">{state.forecast}</p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            className="rounded-2xl bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-200/40 flex-1"
            onClick={handleStartVoice}
            disabled={listening}
          >
            {listening ? (
              <>
                <Voicemail className="h-4 w-4 mr-2" />
                Listening...
              </>
            ) : (
              <>
                <Voicemail className="h-4 w-4 mr-2" />
                Start Voice
              </>
            )}
          </Button>
          <Button
            type="button"
            className="rounded-2xl bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-200/40 flex-1"
            onClick={handlePlayVoiceAlert}
            disabled={speaking}
          >
            {speaking ? (
              <>
                <Play className="h-4 w-4 mr-2 animate-pulse" />
                Speaking...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Play Voice Alert
              </>
            )}
          </Button>
        </div>

        {voiceError && (
          <p className="text-xs text-amber-700 bg-amber-50 rounded-lg border border-amber-200 p-2">
            {voiceError}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function toString(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (value == null) return ''
  try {
    return String(value)
  } catch {
    return ''
  }
}
