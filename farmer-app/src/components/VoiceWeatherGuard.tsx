'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Droplets,
  Loader2,
  Play,
  RefreshCw,
  Square,
  Thermometer,
} from 'lucide-react'

interface VoiceWeatherGuardProps {
  defaultLat?: number
  defaultLon?: number
  defaultVillageTe?: string
  defaultVillageEn?: string
}

interface WeatherData {
  current: {
    temperature_2m: number
    relative_humidity_2m: number
    apparent_temperature: number
    is_day: number
    precipitation: number
    weather_code: number
    wind_speed_10m: number
  }
  daily: {
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    precipitation_probability_max: number[]
  }
}

const DEFAULT_LAT = 13.8421
const DEFAULT_LON = 77.7985
const DEFAULT_VILLAGE_TE = 'హరేసముద్రం'
const DEFAULT_VILLAGE_EN = 'Haresamudram'

function buildAdvice(
  lang: 'te' | 'en',
  rainToday: number,
  maxTemp: number,
  wind: number,
): string {
  if (rainToday >= 50) {
    return lang === 'te'
      ? 'ఈరోజు వర్షం అవకాశం ఎక్కువ, పురుగుమందు పిచికారీ వాయిదా వేయండి.'
      : 'High rain chance today; postpone pesticide spraying.'
  }
  if (maxTemp >= 35) {
    return lang === 'te'
      ? 'ఉష్ణోగ్రత ఎక్కువ, మధ్యాహ్నం పిచికారీ మానుకోండి; ఉదయం చేయండి.'
      : 'High heat; avoid midday spraying; spray in early morning.'
  }
  if (wind >= 20) {
    return lang === 'te'
      ? 'గాలి ఎక్కువ, పిచికారీ వాయిదా వేయండి.'
      : 'Strong wind; postpone spraying.'
  }
  return lang === 'te'
    ? 'వాతావరణం అనుకూలం; ఉదయం పిచికారీ చేయవచ్చు.'
    : 'Weather is suitable; you can spray in the morning.'
}

export default function VoiceWeatherGuard({
  defaultLat = DEFAULT_LAT,
  defaultLon = DEFAULT_LON,
  defaultVillageTe = DEFAULT_VILLAGE_TE,
  defaultVillageEn = DEFAULT_VILLAGE_EN,
}: VoiceWeatherGuardProps) {
  const [lang, setLang] = useState<'te' | 'en'>('te')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<WeatherData | null>(null)
  const [speaking, setSpeaking] = useState(false)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const mountedRef = useRef(true)

  const lat = defaultLat
  const lon = defaultLon
  const villageTe = defaultVillageTe
  const villageEn = defaultVillageEn

  const fetchWeather = useCallback(async () => {
    if (!mountedRef.current) return
    setLoading(true)
    setError(null)
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=2`
      const res = await fetch(url, { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = (await res.json()) as WeatherData
      if (!json?.current || !json?.daily) throw new Error('Invalid weather data')
      if (!mountedRef.current) return
      setData(json)
    } catch (err) {
      if (!mountedRef.current) return
      console.warn('Weather fetch failed.', err)
      setError(
        lang === 'te'
          ? 'వాతావరణ డేటా లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి.'
          : 'Weather data could not be loaded. Please retry.',
      )
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [lat, lon, lang])

  useEffect(() => {
    mountedRef.current = true
    fetchWeather()
    return () => {
      mountedRef.current = false
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
      }
    }
  }, [fetchWeather])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    const synth = window.speechSynthesis
    const updateVoices = () => {
      const list = synth.getVoices()
      if (Array.isArray(list)) setVoices(list)
    }
    updateVoices()
    synth.onvoiceschanged = updateVoices
    return () => {
      synth.onvoiceschanged = null
    }
  }, [])

  const handleToggleLang = (next: 'te' | 'en') => {
    setLang(next)
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
    setSpeaking(false)
  }

  const handleRefresh = () => {
    fetchWeather()
  }

  const handleVoiceToggle = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setError(
        lang === 'te'
          ? 'ఈ బ్రౌజర్‌లో వాయిస్ మద్దతు లేదు.'
          : 'Voice is not supported in this browser.',
      )
      return
    }
    const synth = window.speechSynthesis
    if (speaking) {
      synth.cancel()
      setSpeaking(false)
      return
    }
    if (!data) return

    const temp = Math.round(data.current.temperature_2m)
    const humidity = Math.round(data.current.relative_humidity_2m)
    const wind = Math.round(data.current.wind_speed_10m)
    const max = Math.round(data.daily.temperature_2m_max[0])
    const min = Math.round(data.daily.temperature_2m_min[0])
    const rainToday = Math.round(data.daily.precipitation_probability_max[0] ?? 0)
    const rainTomorrow = Math.round(data.daily.precipitation_probability_max[1] ?? 0)
    const village = lang === 'te' ? villageTe : villageEn
    const advice = buildAdvice(lang, rainToday, max, wind)

    const text =
      lang === 'te'
        ? `${village}లో ప్రస్తుత ఉష్ణోగ్రత ${temp} డిగ్రీలు, గరిష్టం ${max} మరియు కనిష్టం ${min} డిగ్రీలు. ఈరోజు వాన అవకాశం ${rainToday} శాతం, రేపు ${rainTomorrow} శాతం. పవన వేగం ${wind} కిలోమీటర్లు ప్రతి గంటకు, తేమ ${humidity} శాతం. సలహా: ${advice}`
        : `In ${village}, current temperature is ${temp} degrees, high ${max} and low ${min}. Today's rain chance is ${rainToday} percent, tomorrow ${rainTomorrow} percent. Wind speed is ${wind} kilometres per hour, humidity is ${humidity} percent. Advice: ${advice}`

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang === 'te' ? 'te-IN' : 'en-IN'
    utterance.rate = 0.92

    const matchingVoice = voices.find((v) =>
      lang === 'te' ? v.lang.toLowerCase().startsWith('te') : v.lang.toLowerCase().startsWith('en'),
    )
    if (matchingVoice) utterance.voice = matchingVoice

    utterance.onstart = () => setSpeaking(true)
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)

    synth.cancel()
    synth.speak(utterance)
  }

  const village = lang === 'te' ? villageTe : villageEn
  const temp = data ? Math.round(data.current.temperature_2m) : null
  const humidity = data ? Math.round(data.current.relative_humidity_2m) : null
  const wind = data ? Math.round(data.current.wind_speed_10m) : null
  const max = data ? Math.round(data.daily.temperature_2m_max[0]) : null
  const min = data ? Math.round(data.daily.temperature_2m_min[0]) : null
  const rainToday = data ? Math.round(data.daily.precipitation_probability_max[0] ?? 0) : null
  const rainTomorrow = data ? Math.round(data.daily.precipitation_probability_max[1] ?? 0) : null
  const advice =
    data && rainToday !== null && max !== null && wind !== null
      ? buildAdvice(lang, rainToday, max, wind)
      : ''

  return (
    <div className="rounded-2xl bg-white shadow-sm border border-gray-100 p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 text-xl">
            🌦️
          </span>
          <div>
            <p className="text-sm font-bold text-gray-900">
              {lang === 'te' ? 'లైవ్ వాతావరణం' : 'Live Weather'}
            </p>
            <p className="text-xs text-gray-500">{village}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-gray-200 bg-gray-50 p-0.5">
            <button
              type="button"
              onClick={() => handleToggleLang('te')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-full transition ${
                lang === 'te' ? 'bg-[#16A34A] text-white' : 'text-gray-600'
              }`}
            >
              తెలుగు
            </button>
            <button
              type="button"
              onClick={() => handleToggleLang('en')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-full transition ${
                lang === 'en' ? 'bg-[#16A34A] text-white' : 'text-gray-600'
              }`}
            >
              EN
            </button>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
            aria-label={lang === 'te' ? 'రిఫ్రెష్' : 'Refresh'}
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-6 text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
          <span className="text-sm">
            {lang === 'te' ? 'వాతావరణం లోడ్ అవుతోంది...' : 'Loading weather...'}
          </span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
          {error}
        </div>
      )}

      {!loading && !error && data && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-sky-50 border border-sky-100 p-3">
              <div className="flex items-center gap-1 text-xs text-sky-600 mb-1">
                <Thermometer className="h-3.5 w-3.5" />
                {lang === 'te' ? 'ఉష్ణోగ్రత' : 'Temperature'}
              </div>
              <p className="text-2xl font-bold text-gray-900">{temp}°C</p>
              <p className="text-xs text-gray-500">
                {lang === 'te' ? 'గరిష్టం' : 'High'} {max}° / {lang === 'te' ? 'కనిష్టం' : 'Low'} {min}°
              </p>
            </div>
            <div className="rounded-xl bg-sky-50 border border-sky-100 p-3">
              <div className="flex items-center gap-1 text-xs text-sky-600 mb-1">
                <Droplets className="h-3.5 w-3.5" />
                {lang === 'te' ? 'తేమ' : 'Humidity'}
              </div>
              <p className="text-2xl font-bold text-gray-900">{humidity}%</p>
              <p className="text-xs text-gray-500">
                {lang === 'te' ? 'పవన వేగం' : 'Wind'} {wind} km/h
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-center">
              <p className="text-xs text-blue-600 mb-1">
                {lang === 'te' ? 'ఈరోజు వాన అవకాశం' : "Today's rain chance"}
              </p>
              <p className="text-xl font-bold text-gray-900">{rainToday}%</p>
            </div>
            <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-center">
              <p className="text-xs text-blue-600 mb-1">
                {lang === 'te' ? 'రేపు వాన అవకాశం' : "Tomorrow's rain chance"}
              </p>
              <p className="text-xl font-bold text-gray-900">{rainTomorrow}%</p>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <p className="text-xs font-semibold text-emerald-800 mb-1">
              {lang === 'te' ? 'వ్యవసాయ సలహా' : 'Farming advice'}
            </p>
            <p className="text-sm text-emerald-900">{advice}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleVoiceToggle}
              disabled={!data}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#16A34A] text-white font-bold h-11 shadow-lg hover:bg-green-700 disabled:opacity-50"
            >
              {speaking ? (
                <>
                  <Square className="h-4 w-4" />
                  {lang === 'te' ? 'ఆపు' : 'Stop Voice'}
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {lang === 'te' ? 'వాయిస్ ప్లే' : 'Play Voice'}
                </>
              )}
            </button>
          </div>
        </>
      )}

    </div>
  )
}
