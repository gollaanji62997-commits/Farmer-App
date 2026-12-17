'use client'

import { useMemo, useState } from 'react'
import { Sparkles, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useI18nStore } from '@/stores/i18n-store'
import {
  MANDI_CROPS,
  getCropForecast,
  getForecastRecommendation,
  type PriceTrend,
} from '@/lib/mandi-prices'

interface PriceForecastCardProps {
  lang?: 'en' | 'te'
}

function formatRupees(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

function TrendBadge({ trend, lang }: { trend: PriceTrend; lang: 'en' | 'te' }) {
  const styles =
    trend === 'up'
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
      : trend === 'down'
      ? 'bg-red-50 text-red-700 ring-red-200'
      : 'bg-amber-50 text-amber-700 ring-amber-200'
  const label =
    trend === 'up'
      ? lang === 'te' ? 'పెరుగుతోంది' : 'Up'
      : trend === 'down'
      ? lang === 'te' ? 'తగ్గుతోంది' : 'Down'
      : lang === 'te' ? 'స్థిరం' : 'Stable'
  const Icon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles}`}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  )
}

export default function PriceForecastCard({ lang: langProp }: PriceForecastCardProps) {
  const storeLang = useI18nStore((s) => s.lang)
  const lang = langProp ?? storeLang
  const [selectedId, setSelectedId] = useState(MANDI_CROPS[0].id)
  const forecast = useMemo(() => {
    const crop = MANDI_CROPS.find((c) => c.id === selectedId) ?? MANDI_CROPS[0]
    return getCropForecast(crop)
  }, [selectedId])

  const { crop, prices, trend, changePercent } = forecast
  const recommendation = getForecastRecommendation(trend, lang)

  const chart = useMemo(() => {
    const width = 420
    const height = 190
    const padLeft = 20
    const padRight = 20
    const padTop = 26
    const padBottom = 30
    const plotW = width - padLeft - padRight
    const plotH = height - padTop - padBottom
    const min = Math.min(...prices)
    const max = Math.max(...prices)
    const span = Math.max(1, max - min)
    const slot = plotW / prices.length
    const barW = Math.max(14, slot * 0.52)
    const bars = prices.map((price, i) => {
      const ratio = (price - min) / span
      const barH = 26 + ratio * (plotH - 26)
      const x = padLeft + i * slot + (slot - barW) / 2
      const y = padTop + (plotH - barH)
      const dayLabel = i === 0 ? (lang === 'te' ? 'ఈరోజు' : 'Today') : `+${i}d`
      const change =
        i === 0 ? 0 : Math.round(((price - prices[0]) / prices[0]) * 1000) / 10
      return { price, x, y, barH, barW, dayLabel, change, i }
    })
    return { width, height, padLeft, padRight, padTop, padBottom, plotH, bars, min, max }
  }, [prices, lang])

  const barColor = trend === 'up' ? '#16a34a' : trend === 'down' ? '#dc2626' : '#d97706'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            {lang === 'te' ? 'AI ధర అంచనా (7 రోజులు)' : 'AI Price Forecast (7 Days)'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'te'
              ? 'వచ్చే 7 రోజుల ధరల అంచనా — క్వింటాల్‌కు ₹ (నమూనా మోడల్)'
              : 'Projected price trend for the next 7 days — ₹ per quintal (simulated model)'}
          </p>
        </div>
        <TrendBadge trend={trend} lang={lang} />
      </div>

      <div className="flex flex-wrap gap-2">
        {MANDI_CROPS.map((c) => {
          const active = c.id === crop.id
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedId(c.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-emerald-700 text-white ring-1 ring-inset ring-emerald-800'
                  : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'
              }`}
            >
              <span aria-hidden="true">{c.emoji}</span>
              {lang === 'te' ? c.teName : c.name}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3 rounded-xl border border-slate-200 bg-white p-3 ring-1 ring-inset ring-slate-200">
          <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${chart.width} ${chart.height}`}
            className="h-auto w-full min-w-[340px]"
            role="img"
            aria-label={`${crop.name} 7 day price forecast`}
          >
            {[0, 0.5, 1].map((t) => {
              const y = chart.padTop + chart.plotH * t
              return (
                <line
                  key={t}
                  x1={chart.padLeft}
                  x2={chart.width - chart.padRight}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
              )
            })}
            <text
              x={chart.width - chart.padRight}
              y={chart.padTop - 8}
              textAnchor="end"
              fontSize="10"
              fill="#64748b"
            >
              {formatRupees(chart.max)}
            </text>
            <text
              x={chart.width - chart.padRight}
              y={chart.padTop + chart.plotH - 4}
              textAnchor="end"
              fontSize="10"
              fill="#64748b"
            >
              {formatRupees(chart.min)}
            </text>
            {chart.bars.map((bar) => (
              <g key={bar.i}>
                <title>{`${bar.dayLabel}: ${formatRupees(bar.price)}`}</title>
                <rect
                  x={bar.x}
                  y={bar.y}
                  width={bar.barW}
                  height={bar.barH}
                  rx={4}
                  fill={bar.i === 0 ? '#0f766e' : barColor}
                  opacity={bar.i === 0 ? 0.85 : 0.9}
                />
                <text
                  x={bar.x + bar.barW / 2}
                  y={bar.y - 5}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#334155"
                  fontWeight="600"
                >
                  ₹{bar.price}
                </text>
                <text
                  x={bar.x + bar.barW / 2}
                  y={chart.height - 12}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748b"
                >
                  {bar.dayLabel}
                </text>
              </g>
            ))}
          </svg>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-2 space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 ring-1 ring-inset ring-slate-200">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {lang === 'te' ? 'ఈరోజు ధర' : 'Today price'}
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatRupees(prices[0])}
              <span className="ml-1 text-xs font-normal text-slate-500">
                /{lang === 'te' ? 'క్వింటాల్' : 'quintal'}
              </span>
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-[11px] text-slate-500">{lang === 'te' ? '7 రోజుల్లో' : 'Day 7 price'}</p>
                <p className="font-semibold text-slate-800">{formatRupees(prices[prices.length - 1])}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-[11px] text-slate-500">{lang === 'te' ? 'మార్పు' : 'Change'}</p>
                <p
                  className={`font-semibold ${
                    changePercent > 0 ? 'text-emerald-700' : changePercent < 0 ? 'text-red-700' : 'text-amber-700'
                  }`}
                >
                  {changePercent > 0 ? '+' : ''}
                  {changePercent}%
                </p>
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 text-sm ring-1 ring-inset ${
              trend === 'up'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 ring-emerald-200'
                : trend === 'down'
                ? 'border-red-200 bg-red-50 text-red-800 ring-red-200'
                : 'border-amber-200 bg-amber-50 text-amber-800 ring-amber-200'
            }`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
              {lang === 'te' ? 'సలహా' : 'Recommendation'}
            </p>
            <p className="mt-1 font-medium">{recommendation}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
