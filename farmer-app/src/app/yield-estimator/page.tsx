'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Volume2,
  Plus,
  Minus,
  TrendingUp,
  ShoppingBag,
} from 'lucide-react'

type Lang = 'te' | 'en'

type YieldResult = {
  crop: string
  areaAcres: number
  yieldKg: { low: number; mid: number; high: number }
  yieldQuintals: { low: number; mid: number; high: number }
  revenueInr: { low: number; mid: number; high: number }
  confidenceNote_te: string
  confidenceNote_en: string
  riskFactors_te: string
  riskFactors_en: string
  tips_te: string
  tips_en: string
  source: string
}

type CropItem = { te: string; en: string; emoji: string; value: string }

const CROPS: CropItem[] = [
  { te: 'టమోటా', en: 'Tomato', emoji: '🍅', value: 'Tomato' },
  { te: 'జొన్న', en: 'Jowar', emoji: '🌾', value: 'Jowar' },
  { te: 'వరి', en: 'Paddy', emoji: '🌾', value: 'Paddy' },
  { te: 'మిర్చి', en: 'Chilli', emoji: '🌶️', value: 'Chilli' },
  { te: 'ఉల్లి', en: 'Onion', emoji: '🧅', value: 'Onion' },
  { te: 'పత్తి', en: 'Cotton', emoji: '☁️', value: 'Cotton' },
  { te: 'వేరుశనగ', en: 'Groundnut', emoji: '🥜', value: 'Groundnut' },
  { te: 'బంగాళాదుంప', en: 'Potato', emoji: '🥔', value: 'Potato' },
  { te: 'మొక్కజొన్న', en: 'Maize', emoji: '🌽', value: 'Maize' },
]

const SOILS = [
  { te: 'ఎర్ర నేల', en: 'Red Soil', value: 'Red Soil' },
  { te: 'నల్ల రేగడి', en: 'Black Soil', value: 'Black Soil' },
  { te: 'ఇసుక నేల', en: 'Sandy', value: 'Sandy' },
  { te: 'ఒండ్రు నేల', en: 'Loamy', value: 'Loamy' },
]

const IRRIGATIONS = [
  { te: 'డ్రిప్', en: 'Drip', value: 'Drip' },
  { te: 'బోరు', en: 'Borewell', value: 'Borewell' },
  { te: 'కాలువ', en: 'Canal', value: 'Canal' },
  { te: 'వర్షాధారం', en: 'Rainfed', value: 'Rainfed' },
]

const HEALTHS = [
  { te: 'ఆరోగ్యంగా ఉంది', en: 'Healthy', value: 'Healthy' },
  { te: 'కొద్దిగా ఒత్తిడి', en: 'Minor Stress', value: 'Minor Stress' },
  { te: 'తెగులు ఉంది', en: 'Pest/Disease', value: 'Pest/Disease' },
]

const DEFAULT_PRICE: Record<string, number> = {
  Tomato: 20, Jowar: 32, Paddy: 22, Chilli: 85, Onion: 24,
  Cotton: 60, Groundnut: 55, Potato: 18, Maize: 24,
}

export default function YieldEstimatorPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [crop, setCrop] = useState<CropItem>(CROPS[0])
  const [variety, setVariety] = useState('')
  const [area, setArea] = useState<number>(1)
  const [soil, setSoil] = useState<string>('Loamy')
  const [irrigation, setIrrigation] = useState<string>('Canal')
  const [health, setHealth] = useState<string>('Healthy')
  const [price, setPrice] = useState<number>(DEFAULT_PRICE[CROPS[0].value])

  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<YieldResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  const handleCropSelect = (c: CropItem) => {
    setCrop(c)
    setPrice(DEFAULT_PRICE[c.value] || 20)
    setResult(null)
  }

  const adjustArea = (delta: number) => {
    setArea((a) => {
      const next = Math.round((a + delta) * 10) / 10
      return next > 0 ? next : 0.1
    })
  }

  const handleSubmit = async () => {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const res = await fetch('/api/yield-estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop: crop.value,
          variety,
          areaAcres: area,
          soilType: soil,
          irrigation,
          cropStage: 'Growing',
          healthStatus: health,
          expectedPricePerKg: price,
          language: lang,
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setError(data?.error || t('లోపం జరిగింది.', 'Something went wrong.'))
        return
      }
      setResult(data as YieldResult)
    } catch {
      setError(t('నెట్‌వర్క్ లోపం.', 'Network error.'))
    } finally {
      setLoading(false)
    }
  }

  const speak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !result) return
    try {
      window.speechSynthesis.cancel()
      const text =
        lang === 'te'
          ? `${result.crop} దిగుబడి. కనిష్ట ${result.yieldQuintals.low} క్వింటాళ్ళు, అంచనా ${result.yieldQuintals.mid}, గరిష్ట ${result.yieldQuintals.high}. ఆదాయం ${result.revenueInr.low} నుండి ${result.revenueInr.high} రూపాయలు.`
          : `${result.crop} yield. Low ${result.yieldQuintals.low} quintals, expected ${result.yieldQuintals.mid}, high ${result.yieldQuintals.high}. Revenue ${result.revenueInr.low} to ${result.revenueInr.high} rupees.`
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      window.speechSynthesis.speak(u)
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
            <p className="text-sm font-extrabold text-gray-900">Yield Estimator</p>
            <p className="text-[10px] text-gray-500">దిగుబడి అంచనా</p>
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

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Crop strip */}
        <div className="rounded-2xl bg-white p-3 shadow-sm border border-gray-100">
          <p className="text-xs font-bold text-gray-700 mb-2">{t('పంటను ఎంచుకోండి', 'Select Crop')}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {CROPS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => handleCropSelect(c)}
                className={`shrink-0 flex flex-col items-center gap-1 rounded-xl border px-3 py-2 min-w-[72px] ${
                  crop.value === c.value ? 'border-[#16A34A] bg-emerald-50' : 'border-gray-200 bg-white'
                }`}
              >
                <span className="text-2xl">{c.emoji}</span>
                <span className="text-[10px] font-bold text-gray-900">{lang === 'te' ? c.te : c.en}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Form */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-4">
          {/* Area */}
          <div>
            <p className="text-xs font-bold text-gray-700 mb-2">{t('పొలం విస్తీర్ణం (ఎకరాలు)', 'Field Area (Acres)')}</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => adjustArea(-0.5)} className="h-11 w-11 rounded-xl border border-gray-200 inline-flex items-center justify-center">
                <Minus className="h-4 w-4" />
              </button>
              <input
                type="number"
                step="0.1"
                value={area}
                onChange={(e) => setArea(parseFloat(e.target.value) || 0.1)}
                className="flex-1 h-11 rounded-xl border border-gray-200 px-3 text-center font-bold text-gray-900"
              />
              <button type="button" onClick={() => adjustArea(0.5)} className="h-11 w-11 rounded-xl border border-gray-200 inline-flex items-center justify-center">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Variety */}
          <div>
            <p className="text-xs font-bold text-gray-700 mb-2">{t('రకం / విత్తనం (ఐచ్ఛికం)', 'Variety / Seed Type (optional)')}</p>
            <input
              value={variety}
              onChange={(e) => setVariety(e.target.value)}
              placeholder="e.g. Hybrid, CSH 24 MF"
              className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
            />
          </div>

          {/* Soil */}
          <PillGroup
            label={t('నేల రకం', 'Soil Type')}
            options={SOILS.map((s) => ({ label: lang === 'te' ? s.te : s.en, value: s.value }))}
            value={soil}
            onChange={setSoil}
          />

          {/* Irrigation */}
          <PillGroup
            label={t('నీటి పారుదల', 'Irrigation')}
            options={IRRIGATIONS.map((s) => ({ label: lang === 'te' ? s.te : s.en, value: s.value }))}
            value={irrigation}
            onChange={setIrrigation}
          />

          {/* Health */}
          <PillGroup
            label={t('పంట ఆరోగ్యం', 'Crop Health')}
            options={HEALTHS.map((s) => ({ label: lang === 'te' ? s.te : s.en, value: s.value }))}
            value={health}
            onChange={setHealth}
          />

          {/* Price */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-gray-700">{t('అంచనా అమ్మకపు ధర (₹/kg)', 'Expected Selling Price (₹/kg)')}</p>
              <button
                type="button"
                onClick={() => router.push('/mandi')}
                className="text-[10px] font-bold text-[#2563EB]"
              >
                {t('లైవ్ మండి ధర చూడండి', 'Check Live Mandi Price')}
              </button>
            </div>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
              className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
            />
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold disabled:opacity-60"
          >
            {loading ? t('లెక్కిస్తోంది...', 'Calculating...') : t('దిగుబడి అంచనా చూడండి', 'Estimate Yield')}
          </button>
        </div>

        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>
        )}

        {result && (
          <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-lg font-extrabold text-gray-900">{result.crop}</p>
              <span className="text-[10px] text-gray-400">{result.source}</span>
            </div>

            {/* Yield range */}
            <div>
              <p className="text-xs font-bold text-gray-700 mb-2">{t('అంచనా దిగుబడి పరిధి', 'Estimated Yield Range')}</p>
              <div className="grid grid-cols-3 gap-3">
                <RangeCard label={t('కనిష్టం', 'Low')} q={result.yieldQuintals.low} kg={result.yieldKg.low} />
                <RangeCard label={t('అంచనా', 'Expected')} q={result.yieldQuintals.mid} kg={result.yieldKg.mid} highlight />
                <RangeCard label={t('గరిష్టం', 'High')} q={result.yieldQuintals.high} kg={result.yieldKg.high} />
              </div>
            </div>

            {/* Revenue range */}
            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-xs font-bold text-emerald-800 mb-1">{t('అంచనా మొత్తం ఆదాయం', 'Estimated Gross Revenue')}</p>
              <p className="text-lg font-extrabold text-[#16A34A]">
                ₹{result.revenueInr.low.toLocaleString()} — ₹{result.revenueInr.high.toLocaleString()}
              </p>
              <p className="text-[10px] text-emerald-700">
                {t('అంచనా మధ్య విలువ', 'Mid estimate')}: ₹{result.revenueInr.mid.toLocaleString()}
              </p>
            </div>

            <p className="text-[10px] text-gray-500">
              {lang === 'te' ? result.confidenceNote_te : result.confidenceNote_en}
            </p>

            <div>
              <p className="text-xs font-bold text-gray-700 mb-1">{t('ప్రధాన ప్రమాదాలు', 'Key Risks')}</p>
              <p className="text-sm text-gray-600">{lang === 'te' ? result.riskFactors_te : result.riskFactors_en}</p>
            </div>

            <div>
              <p className="text-xs font-bold text-gray-700 mb-1">{t('సలహాలు', 'Actionable Tips')}</p>
              <p className="text-sm text-gray-600 whitespace-pre-line">{lang === 'te' ? result.tips_te : result.tips_en}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={speak}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#16A34A]"
              >
                <Volume2 className="h-4 w-4" /> 🔊 {t('వినండి', 'Listen')}
              </button>
              <button
                type="button"
                onClick={() => router.push('/')}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#2563EB]"
              >
                <TrendingUp className="h-4 w-4" /> {t('పంటను అమ్మండి', 'Sell My Harvest')}
              </button>
              <button
                type="button"
                onClick={() => router.push('/mandi')}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#2563EB]"
              >
                <ShoppingBag className="h-4 w-4" /> {t('లైవ్ మండి ధర', 'Live Mandi Price')}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function PillGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { label: string; value: string }[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div>
      <p className="text-xs font-bold text-gray-700 mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`px-3 py-2 rounded-full text-xs font-bold border ${
              value === o.value
                ? 'bg-[#16A34A] text-white border-[#16A34A]'
                : 'bg-white text-gray-700 border-gray-200'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function RangeCard({ label, q, kg, highlight }: { label: string; q: number; kg: number; highlight?: boolean }) {
  return (
    <div className={`rounded-xl p-3 text-center border ${highlight ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-50 border-gray-100'}`}>
      <p className="text-[10px] font-bold text-gray-600">{label}</p>
      <p className={`text-sm font-extrabold ${highlight ? 'text-[#16A34A]' : 'text-gray-900'}`}>{q} q</p>
      <p className="text-[9px] text-gray-500">{kg} kg</p>
    </div>
  )
}