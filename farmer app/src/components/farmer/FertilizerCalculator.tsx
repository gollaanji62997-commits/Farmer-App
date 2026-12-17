'use client'

import { useMemo, useState } from 'react'
import { Calculator, Droplets, Leaf, Sprout } from 'lucide-react'
import { useI18nStore } from '@/stores/i18n-store'

type Lang = 'en' | 'te'

interface CropFertilizerData {
  id: string
  name: string
  teName: string
  emoji: string
  basal: { dap: number; mop: number; urea: number }
  top: { urea: number; mop: number }
  vermicompost: number // tonnes per acre
  fym: number // tonnes per acre
  wateringEn: string
  wateringTe: string
}

const CROPS: CropFertilizerData[] = [
  {
    id: 'tomato',
    name: 'Tomato',
    teName: 'టమోటా',
    emoji: '🍅',
    basal: { dap: 50, mop: 30, urea: 15 },
    top: { urea: 35, mop: 10 },
    vermicompost: 1.5,
    fym: 6,
    wateringEn: 'Irrigate on day 3 after transplanting, then every 4–5 days. Keep the soil moist, not wet.',
    wateringTe: 'నాటిన 3వ రోజు నీరు ఇవ్వండి, తర్వాత ప్రతి 4–5 రోజులకు ఒకసారి. నేల తేమగా ఉండాలి, నీరు నిలవకూడదు.',
  },
  {
    id: 'paddy',
    name: 'Paddy',
    teName: 'వరి',
    emoji: '🍚',
    basal: { dap: 55, mop: 25, urea: 20 },
    top: { urea: 40, mop: 0 },
    vermicompost: 1.2,
    fym: 5,
    wateringEn: 'Maintain 2–3 cm standing water after transplanting. Drain the field for 2 days before top-dressing.',
    wateringTe: 'నాటిన తర్వాత 2–3 సెం.మీ నీరు నిలపండి. పైపు ఎరువు వేయడానికి ముందు 2 రోజులు నీరు తీసేయండి.',
  },
  {
    id: 'groundnut',
    name: 'Groundnut',
    teName: 'వేరుశనగ',
    emoji: '🥜',
    basal: { dap: 35, mop: 20, urea: 8 },
    top: { urea: 15, mop: 0 },
    vermicompost: 1.0,
    fym: 4,
    wateringEn: 'Give light irrigation every 7–10 days. Water is most important at flowering and pod formation.',
    wateringTe: 'ప్రతి 7–10 రోజులకు తేలికగా నీరు ఇవ్వండి. పూత మరియు కాయ దశలో నీరు చాలా ముఖ్యం.',
  },
  {
    id: 'chilli',
    name: 'Red Chilli',
    teName: 'ఎర్ర మిర్చి',
    emoji: '🌶️',
    basal: { dap: 45, mop: 30, urea: 18 },
    top: { urea: 30, mop: 10 },
    vermicompost: 1.5,
    fym: 6,
    wateringEn: 'Irrigate every 5–7 days. Avoid water stress during flowering; it causes flower drop.',
    wateringTe: 'ప్రతి 5–7 రోజులకు నీరు ఇవ్వండి. పూత సమయంలో నీటి కొరత ఉండకూడదు; పూత రాలిపోతుంది.',
  },
  {
    id: 'cotton',
    name: 'Cotton',
    teName: 'పత్తి',
    emoji: '☁️',
    basal: { dap: 45, mop: 25, urea: 15 },
    top: { urea: 35, mop: 0 },
    vermicompost: 1.2,
    fym: 5,
    wateringEn: 'Irrigate every 8–10 days. Give water at flowering and boll formation stages.',
    wateringTe: 'ప్రతి 8–10 రోజులకు నీరు ఇవ్వండి. పూత మరియు కాయ దశలో నీరు ఇవ్వండి.',
  },
  {
    id: 'onion',
    name: 'Onion',
    teName: 'ఉల్లిపాయ',
    emoji: '🧅',
    basal: { dap: 40, mop: 25, urea: 20 },
    top: { urea: 30, mop: 0 },
    vermicompost: 1.5,
    fym: 6,
    wateringEn: 'Irrigate every 5–7 days. Stop watering 10 days before harvest to get firm bulbs.',
    wateringTe: 'ప్రతి 5–7 రోజులకు నీరు ఇవ్వండి. కోతకు 10 రోజులు ముందు నీరు ఆపండి; గడ్డ గట్టిగా ఉంటుంది.',
  },
]

const SOILS = [
  { id: 'red', name: 'Red', teName: 'ఎర్ర నేల', factor: 1.0 },
  { id: 'black', name: 'Black', teName: 'నల్ల నేల', factor: 0.9 },
  { id: 'sandy', name: 'Sandy', teName: 'ఇసుక నేల', factor: 1.15 },
  { id: 'clay', name: 'Clay / Loamy', teName: 'బంకమట్టి / లోమీ నేల', factor: 0.95 },
]

function formatKg(value: number): string {
  if (value <= 0) return '0'
  return value < 10 ? value.toFixed(1) : String(Math.round(value))
}

function formatTonnes(value: number): string {
  return value.toFixed(2)
}

export default function FertilizerCalculator({ lang: langProp }: { lang?: Lang }) {
  const storeLang = useI18nStore((s) => s.lang)
  const lang: Lang = langProp ?? (storeLang === 'te' ? 'te' : 'en')

  const [cropId, setCropId] = useState(CROPS[0].id)
  const [soilId, setSoilId] = useState(SOILS[0].id)
  const [areaInput, setAreaInput] = useState('1')

  const area = useMemo(() => {
    const n = parseFloat(areaInput)
    if (Number.isNaN(n)) return 0.5
    return Math.min(20, Math.max(0.5, n))
  }, [areaInput])

  const crop = CROPS.find((c) => c.id === cropId) ?? CROPS[0]
  const soil = SOILS.find((s) => s.id === soilId) ?? SOILS[0]

  const calc = useMemo(() => {
    const f = area * soil.factor
    // Paddy needs at least 50 kg DAP per acre (1 bag), even on rich black soil.
    const minDap = crop.id === 'paddy' ? 50 * area : 0
    return {
      basal: {
        dap: Math.max(minDap, crop.basal.dap * f),
        mop: crop.basal.mop * f,
        urea: crop.basal.urea * f,
      },
      top: {
        urea: crop.top.urea * f,
        mop: crop.top.mop * f,
      },
      vermicompost: crop.vermicompost * area,
      fym: crop.fym * area,
    }
  }, [area, crop, soil])

  const tr = {
    title: lang === 'te' ? 'ఎరువుల లెక్కింపు' : 'Fertilizer Calculator',
    subtitle:
      lang === 'te'
        ? 'పంట, విస్తీర్ణం మరియు నేల రకం ప్రకారం సుమారు ఎరువుల మోతాదు'
        : 'Approximate fertilizer dosage by crop, land area and soil type',
    cropLabel: lang === 'te' ? 'పంట' : 'Crop',
    areaLabel: lang === 'te' ? 'విస్తీర్ణం (ఎకరాలు)' : 'Land area (acres)',
    soilLabel: lang === 'te' ? 'నేల రకం' : 'Soil type',
    basalTitle: lang === 'te' ? 'బేసల్ ఎరువు (నాటే సమయంలో)' : 'Basal fertilizer (at planting)',
    topTitle: lang === 'te' ? 'టాప్-డ్రెస్సింగ్ (తర్వాత)' : 'Top-dressing (later)',
    organicTitle: lang === 'te' ? 'సేంద్రియ ప్రత్యామ్నాయం' : 'Organic alternative',
    urea: lang === 'te' ? 'యూరియా' : 'Urea',
    dap: 'DAP',
    mop: lang === 'te' ? 'MOP (పొటాష్)' : 'MOP (Potash)',
    vermicompost: lang === 'te' ? 'వర్మీకంపోస్ట్' : 'Vermicompost',
    fym: lang === 'te' ? 'పశువుల ఎరువు (FYM)' : 'Farmyard Manure (FYM)',
    wateringTitle: lang === 'te' ? 'నీటిపారుదల చిట్కా' : 'Watering tip',
    kg: lang === 'te' ? 'కి.గ్రా' : 'kg',
    tonnes: lang === 'te' ? 'టన్నులు' : 'tonnes',
  }

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-5 text-slate-900 ring-1 ring-inset ring-emerald-100">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Calculator className="h-5 w-5 text-emerald-600" />
            {tr.title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{tr.subtitle}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
          <Sprout className="h-3.5 w-3.5" />
          {lang === 'te' ? 'సుమారు మోతాదు' : 'Approximate dose'}
        </span>
      </div>

      {/* Inputs */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="min-w-0">
          <label htmlFor="fert-crop" className="mb-1 block text-xs font-medium text-slate-600">
            {tr.cropLabel}
          </label>
          <select
            id="fert-crop"
            value={cropId}
            onChange={(e) => setCropId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 ring-1 ring-inset ring-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {lang === 'te' ? c.teName : c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="fert-area" className="mb-1 block text-xs font-medium text-slate-600">
            {tr.areaLabel}
          </label>
          <input
            id="fert-area"
            type="number"
            min={0.5}
            max={20}
            step={0.5}
            value={areaInput}
            onChange={(e) => setAreaInput(e.target.value)}
            onBlur={() => setAreaInput(String(area))}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 ring-1 ring-inset ring-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <p className="mt-1 text-[11px] text-slate-400">0.5 – 20 acres</p>
        </div>

        <div className="min-w-0">
          <label htmlFor="fert-soil" className="mb-1 block text-xs font-medium text-slate-600">
            {tr.soilLabel}
          </label>
          <select
            id="fert-soil"
            value={soilId}
            onChange={(e) => setSoilId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 ring-1 ring-inset ring-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {SOILS.map((s) => (
              <option key={s.id} value={s.id}>
                {lang === 'te' ? s.teName : s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Outputs */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {tr.basalTitle}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
            <li className="flex items-center justify-between gap-2">
              <span>DAP</span>
              <span className="font-semibold text-slate-900">{formatKg(calc.basal.dap)} {tr.kg}</span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span>{tr.mop}</span>
              <span className="font-semibold text-slate-900">{formatKg(calc.basal.mop)} {tr.kg}</span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span>{tr.urea}</span>
              <span className="font-semibold text-slate-900">{formatKg(calc.basal.urea)} {tr.kg}</span>
            </li>
          </ul>
        </div>

        <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {tr.topTitle}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
            <li className="flex items-center justify-between gap-2">
              <span>{tr.urea}</span>
              <span className="font-semibold text-slate-900">{formatKg(calc.top.urea)} {tr.kg}</span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span>MOP</span>
              <span className="font-semibold text-slate-900">{formatKg(calc.top.mop)} {tr.kg}</span>
            </li>
          </ul>
        </div>

        <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            {tr.organicTitle}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-emerald-900">
            <li className="flex items-center justify-between gap-2">
              <span>{tr.vermicompost}</span>
              <span className="font-semibold">{formatTonnes(calc.vermicompost)} {tr.tonnes}</span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span>{tr.fym}</span>
              <span className="font-semibold">{formatTonnes(calc.fym)} {tr.tonnes}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Watering tip */}
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-sm text-sky-900">
        <Droplets className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
        <p>
          <span className="font-semibold">{tr.wateringTitle}:</span>{' '}
          {lang === 'te' ? crop.wateringTe : crop.wateringEn}
        </p>
      </div>

      {/* Approximate note */}
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
        <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div className="space-y-1">
          <p>
            ఈ విలువలు సుమారు సాధారణ మార్గదర్శకాలు మాత్రమే. ఖచ్చితమైన మోతాదు కోసం స్థానిక నేల పరీక్ష చేయించుకోండి.
          </p>
          <p>
            These values are approximate general guidelines only. Do a local soil test for the exact dosage.
          </p>
        </div>
      </div>
    </section>
  )
}
