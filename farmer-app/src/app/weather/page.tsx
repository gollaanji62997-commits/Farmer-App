'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  RefreshCw,
  MapPin,
  Search,
  Navigation,
  Volume2,
  Droplets,
  Wind,
  Thermometer,
  CloudRain,
} from 'lucide-react'

type Lang = 'te' | 'en'

type CurrentWeather = {
  temperature_2m: number
  relative_humidity_2m: number
  precipitation: number
  weather_code: number
  wind_speed_10m: number
}

type DailyWeather = {
  time: string[]
  weather_code: number[]
  temperature_2m_max: number[]
  temperature_2m_min: number[]
  precipitation_probability_max: number[]
  precipitation_sum: number[]
  wind_speed_10m_max: number[]
}

type HourlyWeather = {
  time: string[]
  temperature_2m: number[]
  precipitation_probability: number[]
  precipitation: number[]
}

type WeatherData = {
  current: CurrentWeather
  daily: DailyWeather
  hourly: HourlyWeather
  timezone: string
}

type GeoResult = {
  id: number
  name: string
  latitude: number
  longitude: number
  country?: string
  admin1?: string
}

function weatherLabel(code: number, lang: Lang): string {
  const map: Record<number, { te: string; en: string; icon: string }> = {
    0: { te: 'నిర్మలం', en: 'Clear sky', icon: '☀️' },
    1: { te: 'ప్రధానంగా నిర్మలం', en: 'Mainly clear', icon: '🌤️' },
    2: { te: 'పాక్షికంగా మేఘావృతం', en: 'Partly cloudy', icon: '⛅' },
    3: { te: 'మేఘావృతం', en: 'Overcast', icon: '☁️' },
    45: { te: 'పొగమంచు', en: 'Fog', icon: '🌫️' },
    48: { te: 'పొగమంచు', en: 'Depositing rime fog', icon: '🌫️' },
    51: { te: 'తేలిక తుంపరలు', en: 'Light drizzle', icon: '🌦️' },
    53: { te: 'తుంపరలు', en: 'Moderate drizzle', icon: '🌦️' },
    55: { te: 'భారీ తుంపరలు', en: 'Dense drizzle', icon: '🌧️' },
    61: { te: 'తేలిక వర్షం', en: 'Slight rain', icon: '🌦️' },
    63: { te: 'మోస్తరు వర్షం', en: 'Moderate rain', icon: '🌧️' },
    65: { te: 'భారీ వర్షం', en: 'Heavy rain', icon: '🌧️' },
    71: { te: 'తేలిక హిమపాతం', en: 'Slight snow', icon: '🌨️' },
    80: { te: 'తేలిక జల్లులు', en: 'Slight rain showers', icon: '🌦️' },
    81: { te: 'మోస్తరు జల్లులు', en: 'Moderate rain showers', icon: '🌧️' },
    82: { te: 'భారీ జల్లులు', en: 'Violent rain showers', icon: '⛈️' },
    95: { te: 'ఉరుములతో వర్షం', en: 'Thunderstorm', icon: '⛈️' },
  }
  const entry = map[code] || { te: 'అనిశ్చితం', en: 'Unknown', icon: '❓' }
  return `${entry.icon} ${lang === 'te' ? entry.te : entry.en}`
}

function weatherIcon(code: number): string {
  const map: Record<number, string> = {
    0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️', 45: '🌫️', 48: '🌫️',
    51: '🌦️', 53: '🌦️', 55: '🌧️', 61: '🌦️', 63: '🌧️', 65: '🌧️',
    71: '🌨️', 80: '🌦️', 81: '🌧️', 82: '⛈️', 95: '⛈️',
  }
  return map[code] || '❓'
}

const DEFAULT_LAT = 13.5503
const DEFAULT_LON = 78.5029

export default function WeatherPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [lat, setLat] = useState<number>(DEFAULT_LAT)
  const [lon, setLon] = useState<number>(DEFAULT_LON)
  const [locationName, setLocationName] = useState<string>('Madanapalle')
  const [data, setData] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>('')
  const [query, setQuery] = useState<string>('')
  const [suggestions, setSuggestions] = useState<GeoResult[]>([])
  const [searching, setSearching] = useState<boolean>(false)

  const fetchWeather = async (latitude: number, longitude: number) => {
    setLoading(true)
    setError(null)
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max&timezone=auto`
      const res = await fetch(url)
      if (!res.ok) throw new Error('fetch failed')
      const json = await res.json()
      setData(json as WeatherData)
      const now = new Date()
      setLastUpdated(
        `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
      )
    } catch {
      setError(
        lang === 'te'
          ? 'లైవ్ వాతావరణ డేటా లోడ్ కాలేదు. దయచేసి ఇంటర్నెట్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.'
          : 'Live weather data could not be loaded right now. Please check your internet and retry.',
      )
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchWeather(DEFAULT_LAT, DEFAULT_LON)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleRefresh = () => fetchWeather(lat, lon)

  const handleGPS = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const la = pos.coords.latitude
        const lo = pos.coords.longitude
        setLat(la)
        setLon(lo)
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${la}&lon=${lo}`,
          )
          const json = await res.json()
          const addr = json?.address || {}
          const name =
            addr.village || addr.town || addr.city || addr.county || addr.state_district || 'My Location'
          setLocationName(name)
        } catch {
          setLocationName('My Location')
        }
        fetchWeather(la, lo)
      },
      () => {
        setError(
          lang === 'te' ? 'లొకేషన్ అనుమతి లేదు.' : 'Location permission denied.',
        )
      },
    )
  }

  const handleSearch = async (q: string) => {
    setQuery(q)
    if (q.trim().length < 2) {
      setSuggestions([])
      return
    }
    setSearching(true)
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`,
      )
      const json = await res.json()
      setSuggestions((json?.results || []) as GeoResult[])
    } catch {
      setSuggestions([])
    } finally {
      setSearching(false)
    }
  }

  const selectLocation = (g: GeoResult) => {
    setLat(g.latitude)
    setLon(g.longitude)
    setLocationName(g.name + (g.admin1 ? `, ${g.admin1}` : ''))
    setSuggestions([])
    setQuery('')
    fetchWeather(g.latitude, g.longitude)
  }

  // Spray advisory derived from live data
  const computeSpray = () => {
    if (!data) return null
    const rainProb = data.daily.precipitation_probability_max?.[0] ?? 0
    const wind = data.daily.wind_speed_10m_max?.[0] ?? data.current.wind_speed_10m
    const activeRain = (data.current.precipitation ?? 0) > 0
    if (rainProb > 50 || activeRain || wind > 25) {
      return {
        level: 'danger' as const,
        te: 'ఈరోజు మందు కొట్టకండి',
        en: 'Do NOT Spray Today',
        color: 'bg-red-100 text-red-700 border-red-200',
      }
    }
    if (rainProb >= 25 || wind >= 15) {
      return {
        level: 'caution' as const,
        te: 'జాగ్రత్త',
        en: 'Caution',
        color: 'bg-amber-100 text-amber-700 border-amber-200',
      }
    }
    return {
      level: 'safe' as const,
      te: 'మందు కొట్టడానికి అనుకూలం',
      en: 'Safe to Spray',
      color: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    }
  }

  const spray = computeSpray()

  const speak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !data) return
    try {
      window.speechSynthesis.cancel()
      const today = data.daily
      const temp = data.current.temperature_2m
      const rainChance = today.precipitation_probability_max?.[0] ?? 0
      const tomorrowRain = today.precipitation_probability_max?.[1] ?? 0
      const text =
        lang === 'te'
          ? `నేటి ఉష్ణోగ్రత ${temp} డిగ్రీలు. రేపటి వర్ష అవకాశం ${tomorrowRain} శాతం. స్ప్రే సలహా: ${spray?.te || ''}.`
          : `Today's temperature is ${temp} degrees. Tomorrow's rain chance is ${tomorrowRain} percent. Spray advice: ${spray?.en || ''}.`
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      window.speechSynthesis.speak(u)
    } catch {
      // ignore
    }
  }

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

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
            <p className="text-sm font-extrabold text-gray-900">Live Weather</p>
            <p className="text-[10px] text-gray-500">లైవ్ వాతావరణం</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
              aria-label="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
              className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
            >
              {lang === 'te' ? 'EN' : 'TE'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Location bar */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#16A34A]" />
            <p className="text-sm font-bold text-gray-900">{locationName}</p>
            {lastUpdated && (
              <span className="text-[10px] text-gray-400 ml-auto">
                {t('చివరి అప్‌డేట్', 'Last updated')}: {lastUpdated}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder={t('గ్రామం/నగరం వెతకండి', 'Search village/city')}
                className="w-full h-11 rounded-xl border border-gray-200 pl-10 pr-3 text-gray-900"
              />
              {suggestions.length > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-xl bg-white border border-gray-200 shadow-lg max-h-48 overflow-y-auto">
                  {suggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectLocation(s)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      {s.name}
                      {s.admin1 ? `, ${s.admin1}` : ''}
                      {s.country ? ` • ${s.country}` : ''}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleGPS}
              className="h-11 px-4 rounded-xl bg-[#16A34A] text-white font-bold inline-flex items-center gap-2"
            >
              <Navigation className="h-4 w-4" />
              📍 {t('నా లొకేషన్', 'Use My GPS')}
            </button>
          </div>
          {searching && <p className="text-xs text-gray-400">Searching...</p>}
        </div>

        {loading && (
          <div className="rounded-2xl bg-white p-8 shadow-sm border border-gray-100 text-center text-gray-500">
            {t('లోడ్ అవుతోంది...', 'Loading live weather...')}
          </div>
        )}

        {error && !loading && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 space-y-3">
            <p className="text-sm text-amber-800">{error}</p>
            <button
              type="button"
              onClick={handleRefresh}
              className="w-full h-11 rounded-full bg-amber-600 text-white font-bold"
            >
              {t('మళ్లీ ప్రయత్నించండి', 'Retry')}
            </button>
          </div>
        )}

        {!loading && !error && data && (
          <>
            {/* Current weather */}
            <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-3xl font-extrabold text-gray-900">
                    {Math.round(data.current.temperature_2m)}°C
                  </p>
                  <p className="text-sm text-gray-600">{weatherLabel(data.current.weather_code, lang)}</p>
                </div>
                <span className="text-5xl">{weatherIcon(data.current.weather_code)}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat icon={<Droplets className="h-4 w-4" />} label={t('తేమ', 'Humidity')} value={`${data.current.relative_humidity_2m}%`} />
                <Stat icon={<Wind className="h-4 w-4" />} label={t('గాలి', 'Wind')} value={`${data.current.wind_speed_10m} km/h`} />
                <Stat icon={<CloudRain className="h-4 w-4" />} label={t('వర్షం', 'Rain')} value={`${data.current.precipitation} mm`} />
                <Stat icon={<Thermometer className="h-4 w-4" />} label={t('ఉష్ణోగ్రత', 'Temp')} value={`${Math.round(data.current.temperature_2m)}°C`} />
              </div>
            </div>

            {/* Spray advisory */}
            {spray && (
              <div className={`rounded-2xl border p-5 space-y-2 ${spray.color}`}>
                <p className="text-lg font-extrabold">{lang === 'te' ? spray.te : spray.en}</p>
                <p className="text-sm">
                  {t('లైవ్ వర్ష అవకాశం', 'Live Rain Chance')}: {data.daily.precipitation_probability_max?.[0] ?? 0}% • {t('గాలి', 'Wind')}: {data.current.wind_speed_10m} km/h • {t('తేమ', 'Humidity')}: {data.current.relative_humidity_2m}%
                </p>
                <p className="text-[10px] opacity-80">
                  {t('డేటా మూలం: Open-Meteo లైవ్ ఉపగ్రహ & వాతావరణ సూచన. స్ప్రే చేయడానికి ముందు స్థానిక ఆకాశ పరిస్థితులను తనిఖీ చేయండి.', 'Data source: Open-Meteo live satellite & meteorological forecast. Verify local sky conditions before spraying.')}
                </p>
                <button
                  type="button"
                  onClick={speak}
                  className="inline-flex items-center gap-2 text-sm font-bold"
                >
                  <Volume2 className="h-4 w-4" /> 🔊 {t('వినండి', 'Listen')}
                </button>
              </div>
            )}

            {/* 24h strip */}
            <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-2">
              <p className="text-sm font-bold text-gray-900">{t('24 గంటల వర్షం & ఉష్ణోగ్రత', '24-Hour Rain & Temp')}</p>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {data.hourly.time.slice(0, 24).map((time, i) => (
                  <div key={time} className="shrink-0 w-16 rounded-xl border border-gray-100 p-2 text-center">
                    <p className="text-[10px] text-gray-500">
                      {new Date(time).getHours().toString().padStart(2, '0')}:00
                    </p>
                    <p className="text-sm font-bold text-gray-900">{Math.round(data.hourly.temperature_2m[i])}°</p>
                    <p className="text-[10px] text-blue-600 font-bold">
                      {data.hourly.precipitation_probability[i]}%
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 7-day forecast */}
            <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-2">
              <p className="text-sm font-bold text-gray-900">{t('7 రోజుల సూచన', '7-Day Forecast')}</p>
              <div className="space-y-2">
                {data.daily.time.map((day, i) => (
                  <div key={day} className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{weatherIcon(data.daily.weather_code[i])}</span>
                      <span className="text-sm font-bold text-gray-900">
                        {i === 0 ? t('ఈరోజు', 'Today') : new Date(day).toLocaleDateString(lang === 'te' ? 'te-IN' : 'en-IN', { weekday: 'short' })}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-600">
                      <span>{Math.round(data.daily.temperature_2m_min[i])}° / {Math.round(data.daily.temperature_2m_max[i])}°</span>
                      <span className="text-blue-600 font-bold">{data.daily.precipitation_probability_max[i]}%</span>
                      <span className="text-gray-500">{data.daily.precipitation_sum[i]}mm</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-gray-50 p-3">
      <div className="flex items-center gap-1 text-gray-500 text-[10px] font-bold">
        {icon}
        {label}
      </div>
      <p className="text-sm font-extrabold text-gray-900 mt-1">{value}</p>
    </div>
  )
}