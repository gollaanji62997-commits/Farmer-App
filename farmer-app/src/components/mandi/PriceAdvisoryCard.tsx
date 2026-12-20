'use client'

import { useMemo } from 'react'
import { useI18nStore } from '@/stores/i18n-store'

type Record = {
  modal_price: number
  arrival_date: string
}

type Advisory = {
  label: string
  color: string
  explanation: string
}

function average(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

export default function PriceAdvisoryCard({ records }: { records: Record[] }) {
  const lang = useI18nStore((s) => s.lang)

  const advisory = useMemo<Advisory>(() => {
    const sorted = [...records].sort((a, b) => {
      // arrival_date dd/mm/yyyy
      const parse = (v: string) => {
        const parts = v.split('/')
        if (parts.length === 3) {
          const [d, m, y] = parts.map(Number)
          if (d && m && y) return new Date(y, m - 1, d).getTime()
        }
        return 0
      }
      return parse(b.arrival_date) - parse(a.arrival_date)
    })
    const modals = sorted.map((r) => Number(r.modal_price)).filter((n) => Number.isFinite(n) && n > 0)
    if (modals.length < 2) {
      const stableText =
        lang === 'te' ? 'ధర స్థిరంగా ఉంది' : lang === 'hi' ? 'भाव स्थिर है' : 'Stable Market'
      const explain =
        lang === 'te'
          ? 'ధరలు స్థిరంగా ఉన్నాయి, తగినంత డేటా లేదు.'
          : lang === 'hi'
          ? 'भाव स्थिर हैं, पर्याप्त डेटा नहीं है।'
          : 'Prices are stable and there is not enough trend data yet.'
      return { label: stableText, color: 'blue', explanation: explain }
    }
    const recent = modals.slice(0, Math.min(3, Math.floor(modals.length / 2) || 1))
    const previous = modals.slice(recent.length, recent.length + recent.length)
    const recentAvg = average(recent)
    const prevAvg = average(previous.length ? previous : modals.slice(recent.length))
    const changePct = prevAvg > 0 ? ((recentAvg - prevAvg) / prevAvg) * 100 : 0

    if (changePct > 2) {
      const label = lang === 'te' ? 'అమ్మడానికి సరైన సమయం' : lang === 'hi' ? 'बेचने का अच्छा समय' : 'Good Time to Sell'
      const explain =
        lang === 'te'
          ? 'ఇటీవల ధరలు పెరుగుతున్నాయి, ఇప్పుడు అమ్మితే మంచి రాబడి వస్తుంది.'
          : lang === 'hi'
          ? 'हाल में भाव बढ़ रहे हैं, अभी बेचने से अच्छा लाभ मिलेगा।'
          : 'Prices are rising recently, so selling now should give better returns.'
      return { label, color: 'emerald', explanation: explain }
    }
    if (changePct < -2) {
      const label = lang === 'te' ? '1–2 రోజులు ఆగితే మంచిది' : lang === 'hi' ? '1–2 दिन रुकें' : 'Hold 1–2 Days'
      const explain =
        lang === 'te'
          ? 'ఇటీవల ధరలు తగ్గుతున్నాయి, కొద్ది రోజులు ఆగి చూడండి.'
          : lang === 'hi'
          ? 'हाल में भाव गिर रहे हैं, कुछ दिन रुक कर देखें।'
          : 'Prices are falling recently, so waiting a day or two may help.'
      return { label, color: 'amber', explanation: explain }
    }
    const label = lang === 'te' ? 'ధర స్థిరంగా ఉంది' : lang === 'hi' ? 'भाव स्थिर है' : 'Stable Market'
    const explain =
      lang === 'te'
        ? 'ధరలు స్థిరంగా ఉన్నాయి, తగిన సమయంలో అమ్మవచ్చు.'
        : lang === 'hi'
        ? 'भाव स्थिर हैं, उचित समय पर बेच सकते हैं।'
        : 'Prices are stable, so you can sell at a suitable time.'
    return { label, color: 'blue', explanation: explain }
  }, [records, lang])

  const colorClasses =
    advisory.color === 'emerald'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : advisory.color === 'amber'
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : 'border-blue-200 bg-blue-50 text-blue-700'

  return (
    <div className={`rounded-2xl border p-4 ${colorClasses}`}>
      <p className="text-sm font-extrabold">{advisory.label}</p>
      <p className="mt-1 text-xs">{advisory.explanation}</p>
    </div>
  )
}
