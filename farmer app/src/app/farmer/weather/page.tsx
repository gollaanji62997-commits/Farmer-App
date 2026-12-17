'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useI18nStore } from '@/stores/i18n-store'
import { useTeluguSpeech } from '@/hooks/useTeluguSpeech'
import {
  Sun,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Wind,
  Droplets,
  Thermometer,
  Eye,
  MapPin,
  RefreshCw,
  CloudSun,
  Sunrise,
  Sunset,
  Umbrella,
  Sprout,
  Volume2,
} from 'lucide-react'

const districts = [
  'Nashik, Maharashtra',
  'Pune, Maharashtra',
  'Mumbai, Maharashtra',
  'Nagpur, Maharashtra',
  'Aurangabad, Maharashtra',
  'Solapur, Maharashtra',
]

const weatherData: Record<string, CurrentWeather> = {
  'Nashik, Maharashtra': {
    temp: 32,
    condition: 'Sunny',
    humidity: 45,
    windSpeed: 12,
    visibility: 10,
    feelsLike: 34,
    uvIndex: 7,
    sunrise: '06:15',
    sunset: '18:45',
    rainfall: 0,
  },
  'Pune, Maharashtra': {
    temp: 30,
    condition: 'Partly Cloudy',
    humidity: 55,
    windSpeed: 8,
    visibility: 8,
    feelsLike: 32,
    uvIndex: 6,
    sunrise: '06:20',
    sunset: '18:40',
    rainfall: 0,
  },
  'Mumbai, Maharashtra': {
    temp: 29,
    condition: 'Humid',
    humidity: 78,
    windSpeed: 15,
    visibility: 6,
    feelsLike: 33,
    uvIndex: 5,
    sunrise: '06:25',
    sunset: '18:35',
    rainfall: 2,
  },
  'Nagpur, Maharashtra': {
    temp: 35,
    condition: 'Hot & Dry',
    humidity: 30,
    windSpeed: 10,
    visibility: 12,
    feelsLike: 38,
    uvIndex: 9,
    sunrise: '06:00',
    sunset: '18:50',
    rainfall: 0,
  },
  'Aurangabad, Maharashtra': {
    temp: 33,
    condition: 'Sunny',
    humidity: 40,
    windSpeed: 14,
    visibility: 10,
    feelsLike: 35,
    uvIndex: 8,
    sunrise: '06:10',
    sunset: '18:48',
    rainfall: 0,
  },
  'Solapur, Maharashtra': {
    temp: 34,
    condition: 'Clear',
    humidity: 35,
    windSpeed: 11,
    visibility: 11,
    feelsLike: 36,
    uvIndex: 8,
    sunrise: '06:05',
    sunset: '18:52',
    rainfall: 0,
  },
}

interface CurrentWeather {
  temp: number
  condition: string
  humidity: number
  windSpeed: number
  visibility: number
  feelsLike: number
  uvIndex: number
  sunrise: string
  sunset: string
  rainfall: number
}

const forecast = [
  { day: 'Today', high: 32, low: 22, condition: 'Sunny', icon: Sun, rain: 0, humidity: 45 },
  { day: 'Tomorrow', high: 28, low: 20, condition: 'Heavy Rain', icon: CloudRain, rain: 60, humidity: 82 },
  { day: 'Wednesday', high: 30, low: 21, condition: 'Partly Cloudy', icon: CloudSun, rain: 20, humidity: 60 },
  { day: 'Thursday', high: 33, low: 23, condition: 'Clear', icon: Sun, rain: 5, humidity: 40 },
  { day: 'Friday', high: 29, low: 19, condition: 'Thunderstorm', icon: CloudLightning, rain: 70, humidity: 75 },
  { day: 'Saturday', high: 27, low: 18, condition: 'Rainy', icon: CloudRain, rain: 55, humidity: 80 },
  { day: 'Sunday', high: 31, low: 22, condition: 'Cloudy', icon: Cloud, rain: 15, humidity: 50 },
]

const farmingTips = [
  {
    title: 'Irrigation Advisory',
    description: 'With heavy rain expected tomorrow, skip irrigation today. Ensure field drainage is clear.',
    icon: Umbrella,
    color: 'bg-blue-50 text-blue-600',
  },
  {
    title: 'Spray Timing',
    description: 'High UV index today. Apply pesticides early morning or late evening for best results.',
    icon: Sun,
    color: 'bg-amber-50 text-amber-600',
  },
  {
    title: 'Harvest Window',
    description: 'Good conditions for harvesting root crops before the rain arrives tomorrow.',
    icon: Sprout,
    color: 'bg-green-50 text-green-600',
  },
]

export default function FarmerWeatherPage() {
  const { lang } = useI18nStore()
  const { speakTelugu } = useTeluguSpeech()
  const [selectedDistrict, setSelectedDistrict] = useState('Nashik, Maharashtra')
  const [loading, setLoading] = useState(false)

  const currentWeather = weatherData[selectedDistrict]

  const handleRefresh = () => {
    setLoading(true)
    setTimeout(() => setLoading(false), 1500)
  }

  const getConditionIcon = (condition: string) => {
    if (condition.includes('Rain') || condition.includes('Humid')) return CloudRain
    if (condition.includes('Cloud') || condition.includes('Partly')) return CloudSun
    if (condition.includes('Hot') || condition.includes('Sunny') || condition.includes('Clear')) return Sun
    if (condition.includes('Thunder')) return CloudLightning
    return Cloud
  }

  const ConditionIcon = getConditionIcon(currentWeather.condition)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold text-gray-900">
            {lang === 'te' ? 'వాతావరణం' : 'Weather'}
          </h1>
          <button
            type="button"
            onClick={() => speakTelugu(
              lang === 'te'
                ? 'మీ పంట ప్రాంతం వాతావరణం సమాచారం ఇక్కడ ఉంది.'
                : 'Real-time weather data for your farm location.'
            )}
            className="p-1 rounded hover:bg-gray-100 transition-colors"
            aria-label="వినండి"
            title="వినండి"
          >
            <Volume2 className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </button>
        </div>
        <p className="text-gray-500">
          {lang === 'te' ? 'మీ పంట స్థలం విషయంగా సజీవ వాతావరణ డేటా' : 'Real-time weather data for your farm location'}
        </p>
        <div className="flex items-center gap-3">
          <Select value={selectedDistrict} onValueChange={setSelectedDistrict}>
            <SelectTrigger className="w-[250px]">
              <MapPin className="h-4 w-4 mr-2 text-gray-400" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Array.isArray(districts) ? districts : []).map((district) => (
                <SelectItem key={district} value={district}>
                  {district}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            className={loading ? 'animate-spin' : ''}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Current Weather */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 rounded-2xl text-white overflow-hidden relative">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -translate-y-12 translate-x-12" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full translate-y-8 -translate-x-8" />
          <CardContent className="relative z-10 p-8">
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="h-4 w-4 text-blue-200" />
              <span className="text-blue-200 text-sm">{selectedDistrict}</span>
              <span className="text-blue-200/60 text-xs">({lang === 'te' ? 'ప్రాంతం' : 'District'})</span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-end gap-2">
                  <span className="text-7xl font-bold">{currentWeather.temp}</span>
                  <span className="text-3xl text-blue-200 mb-2">°C</span>
                </div>
                <p className="text-xl text-blue-100 mt-2">{currentWeather.condition}</p>
                <p className="text-blue-200 text-sm mt-1">
                  Feels like {currentWeather.feelsLike}°C
                </p>
              </div>
              <ConditionIcon className="h-24 w-24 text-white/90" />
            </div>

            <div className="grid grid-cols-4 gap-4 mt-8 pt-6 border-t border-white/20">
              <div className="text-center">
                <Droplets className="h-5 w-5 mx-auto mb-1 text-blue-200" />
                <p className="text-xs text-blue-200">{lang === 'te' ? 'తేమ' : 'Humidity'}</p>
                <p className="text-lg font-bold">{currentWeather.humidity}%</p>
              </div>
              <div className="text-center">
                <Wind className="h-5 w-5 mx-auto mb-1 text-blue-200" />
                <p className="text-xs text-blue-200">{lang === 'te' ? 'పవన వేగం' : 'Wind'}</p>
                <p className="text-lg font-bold">{currentWeather.windSpeed} km/h</p>
              </div>
              <div className="text-center">
                <Eye className="h-5 w-5 mx-auto mb-1 text-blue-200" />
                <p className="text-xs text-blue-200">{lang === 'te' ? 'దృశ్యత్వం' : 'Visibility'}</p>
                <p className="text-lg font-bold">{currentWeather.visibility} km</p>
              </div>
              <div className="text-center">
                <Umbrella className="h-5 w-5 mx-auto mb-1 text-blue-200" />
                <p className="text-xs text-blue-200">{lang === 'te' ? 'వర్షపాతం' : 'Rainfall'}</p>
                <p className="text-lg font-bold">{currentWeather.rainfall} mm</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <div className="space-y-4">
          <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-amber-50">
                  <Thermometer className="h-6 w-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{lang === 'te' ? 'యూవీ ఇండెక్స్' : 'UV Index'}</p>
                  <p className="text-2xl font-bold text-gray-900">{currentWeather.uvIndex}</p>
                  <p className="text-xs text-amber-600 font-medium">{lang === 'te' ? 'ఎక్కువ - రక్షణ వాడండి' : 'High - Use Protection'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-orange-50">
                  <Sunrise className="h-6 w-6 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{lang === 'te' ? 'ఉదయం' : 'Sunrise'}</p>
                  <p className="text-2xl font-bold text-gray-900">{currentWeather.sunrise}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-purple-50">
                  <Sunset className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{lang === 'te' ? 'సూర్యాస్తమయం' : 'Sunset'}</p>
                  <p className="text-2xl font-bold text-gray-900">{currentWeather.sunset}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 7-Day Forecast */}
      <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-gray-900">{lang === 'te' ? '7-రోజుల అంచనా' : '7-Day Forecast'}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
            {(Array.isArray(forecast) ? forecast : []).map((day, i) => (
              <div
                key={day.day}
                className={`p-4 rounded-xl text-center transition-all ${
                  i === 0
                    ? 'bg-farmer-50 border-2 border-farmer-200'
                    : 'bg-gray-50 border border-gray-100 hover:bg-gray-100'
                }`}
              >
                <p
                  className={`text-sm font-semibold ${
                    i === 0 ? 'text-farmer-700' : 'text-gray-700'
                  }`}
                >
                  {day.day}
                </p>
                <day.icon
                  className={`h-8 w-8 mx-auto my-3 ${
                    day.condition.includes('Rain') || day.condition.includes('Thunder')
                      ? 'text-blue-500'
                      : day.condition.includes('Cloud')
                      ? 'text-gray-400'
                      : 'text-amber-500'
                  }`}
                />
                <div className="flex items-center justify-center gap-1">
                  <span className="text-lg font-bold text-gray-900">{day.high}°</span>
                  <span className="text-sm text-gray-400">/ {day.low}°</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">{day.condition}</p>
                {day.rain > 0 && (
                  <div className="flex items-center justify-center gap-1 mt-2">
                    <Droplets className="h-3 w-3 text-blue-400" />
                    <span className="text-xs text-blue-500 font-medium">{day.rain}%</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Farming Weather Tips */}
      <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Sprout className="h-5 w-5 text-farmer-600" />
            {lang === 'te' ? 'వ్యవసాయ వాతావరణ సలహాలు' : 'Farming Weather Tips'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(Array.isArray(farmingTips) ? farmingTips : []).map((tip) => (
              <div
                key={tip.title}
                className="p-4 rounded-xl border border-gray-100 hover:shadow-md transition-shadow"
              >
                <div className={`p-2.5 rounded-lg ${tip.color} w-fit mb-3`}>
                  <tip.icon className="h-5 w-5" />
                </div>
                <h4 className="font-semibold text-gray-900 mb-1">
                  {lang === 'te' ? (tip.title === 'Irrigation Advisory' ? 'నీటి సరఫరా సలహా' : tip.title === 'Spray Timing' ? 'నిండి సమయం' : 'ఫసలు విరిసే సమయం') : tip.title}
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {lang === 'te' ? (tip.title === 'Irrigation Advisory' ? 'రేపు భారీ వర్షం ఉన్నట్లు అంచనా వేసినందున, ఈ రోజు నీటి సరఫరాను విసరించండి. పొల డ్రెయినేజీ సుస్పష్టంగా ఉండేలా చూసుకోండి.' : tip.title === 'Spray Timing' ? 'ఈ రోజు ఎక్కువ యువీ ఇండెక్స్. మొదట ఉదయం లేదా చివర సాయంత్రంలో కీటకనాశినులు వేయడం మంచిది.' : 'రేపు వర్షం రావడం ముందు మూలి పంటలను సేకరించడానికి మంచి పరిస్థితులు.') : tip.description}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
