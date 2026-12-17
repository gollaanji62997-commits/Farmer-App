'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  Gauge,
  Landmark,
  Lightbulb,
  ShieldCheck,
  Sprout,
  Wallet,
} from 'lucide-react'
import { useI18nStore } from '@/stores/i18n-store'
import { useAuthStore } from '@/stores/auth-store'
import { useOrderStore, seedFarmer, seedProducts } from '@/stores/app-data-store'
import { useFarmerSettingsStore } from '@/stores/farmer-settings-store'
import { getScopedFarmerOrders } from '@/lib/farmer-assistant'
import type { Product } from '@/types'

type Lang = 'en' | 'te'
type Tier = 'building' | 'fair' | 'good' | 'strong'

const PRODUCTS_STORAGE_KEY = 'farmer_products_v1'

function loadStoredProducts(): Product[] {
  if (typeof window === 'undefined') return seedProducts
  try {
    const raw = window.localStorage.getItem(PRODUCTS_STORAGE_KEY)
    if (!raw) return seedProducts
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return seedProducts
    return parsed as Product[]
  } catch {
    return seedProducts
  }
}

function formatRupees(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

const TIER_INFO: Record<
  Tier,
  {
    en: string
    te: string
    color: string
    bar: string
    loanCap: number
  }
> = {
  building: {
    en: 'Building',
    te: 'నిర్మాణ దశ',
    color: 'bg-amber-50 text-amber-700 ring-amber-200',
    bar: 'bg-amber-500',
    loanCap: 25000,
  },
  fair: {
    en: 'Fair',
    te: 'సాధారణం',
    color: 'bg-sky-50 text-sky-700 ring-sky-200',
    bar: 'bg-sky-500',
    loanCap: 50000,
  },
  good: {
    en: 'Good',
    te: 'మంచి',
    color: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    bar: 'bg-emerald-500',
    loanCap: 100000,
  },
  strong: {
    en: 'Strong',
    te: 'బలమైనది',
    color: 'bg-emerald-100 text-emerald-800 ring-emerald-300',
    bar: 'bg-emerald-600',
    loanCap: 200000,
  },
}

function tierFromScore(score: number): Tier {
  if (score >= 700) return 'strong'
  if (score >= 580) return 'good'
  if (score >= 480) return 'fair'
  return 'building'
}

export default function FarmCreditScore({ lang: langProp }: { lang?: Lang }) {
  const storeLang = useI18nStore((s) => s.lang)
  const lang: Lang = langProp ?? (storeLang === 'te' ? 'te' : 'en')
  const user = useAuthStore((s) => s.user)
  const orders = useOrderStore((s) => s.orders)
  const kycVerified = useFarmerSettingsStore((s) => s.kyc.verified)
  const [products, setProducts] = useState<Product[]>(seedProducts)

  useEffect(() => {
    setProducts(loadStoredProducts())
  }, [])

  const metrics = useMemo(() => {
    const farmerIds = [seedFarmer.id, user?.id].filter(Boolean) as string[]
    const scopedOrders = getScopedFarmerOrders(Array.isArray(orders) ? orders : [], farmerIds)
    const validOrders = scopedOrders.filter((o) => o.status !== 'CANCELLED')
    const deliveredOrders = validOrders.filter((o) => o.status === 'DELIVERED')
    const activeListings = (Array.isArray(products) ? products : []).filter(
      (p) => farmerIds.includes(p.farmerId) && p.isAvailable !== false
    ).length

    // Use sensible baseline values when the farmer has no orders yet.
    const hasOrders = validOrders.length > 0
    const completedCount = hasOrders ? deliveredOrders.length : 2
    const totalRevenue = hasOrders
      ? validOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0)
      : 5000

    return { completedCount, totalRevenue, activeListings }
  }, [orders, products, user?.id])

  const score = useMemo(() => {
    const base = 400
    const completedPoints = Math.min(160, metrics.completedCount * 40)
    const revenuePoints = Math.min(150, Math.round(metrics.totalRevenue / 50))
    const listingPoints = Math.min(120, metrics.activeListings * 20)
    const kycPoints = kycVerified ? 40 : 0
    return Math.max(300, Math.min(850, Math.round(base + completedPoints + revenuePoints + listingPoints + kycPoints)))
  }, [metrics, kycVerified])

  const tier = tierFromScore(score)
  const info = TIER_INFO[tier]
  const progressPct = Math.round(((score - 300) / (850 - 300)) * 100)

  const tr = {
    title: lang === 'te' ? 'వ్యవసాయ క్రెడిట్ స్కోరు' : 'Farm Credit Score',
    subtitle:
      lang === 'te'
        ? 'మీ ఆర్డర్లు, అమ్మకాలు మరియు ఉత్పత్తుల ఆధారంగా ఊహాత్మక స్కోరు'
        : 'Illustrative score based on your orders, sales and listings',
    scoreLabel: lang === 'te' ? 'మీ స్కోరు' : 'Your score',
    tierLabel: lang === 'te' ? 'స్థాయి' : 'Tier',
    completed: lang === 'te' ? 'పూర్తయిన ఆర్డర్లు' : 'Completed orders',
    revenue: lang === 'te' ? 'మొత్తం రాబడి' : 'Total revenue',
    listings: lang === 'te' ? 'క్రియాశీల ఉత్పత్తులు' : 'Active listings',
    loanLabel: lang === 'te' ? 'సుమారు పంట రుణ అర్హత' : 'Approx. crop loan eligibility',
    loanUpTo: lang === 'te' ? 'వరకు' : 'up to',
    loanNote:
      lang === 'te'
        ? 'ఇది ఊహాత్మక సూచన మాత్రమే. అసలు రుణ మొత్తం బ్యాంకు నిర్ణయిస్తుంది.'
        : 'This is an illustrative indicator only. The actual loan amount is decided by the bank.',
    tipsTitle: lang === 'te' ? 'స్కోరు మెరుగుపరచడానికి చిట్కాలు' : 'Tips to improve your score',
    tips: [
      {
        en: 'Deliver orders on time and avoid cancellations to build trust.',
        te: 'నమ్మకం పెంచడానికి ఆర్డర్లను సమయానికి అందించండి, రద్దులు తగ్గించండి.',
      },
      {
        en: 'Complete your KYC and link your Aadhaar and bank account.',
        te: 'మీ కేవైసీ పూర్తి చేసి ఆధార్, బ్యాంకు ఖాతాను లింక్ చేయండి.',
      },
      {
        en: 'Add more verified product listings with clear photos and stock.',
        te: 'స్పష్టమైన ఫోటోలు, స్టాక్‌తో మరిన్ని ధృవీకరించిన ఉత్పత్తులు జోడించండి.',
      },
    ],
    noteTitle: lang === 'te' ? 'ముఖ్య గమనిక' : 'Important note',
    noteTe:
      'ఇది యాప్‌లో చూపించే ఊహాత్మక స్కోరు మాత్రమే. ఇది అధికారిక బ్యాంకు లేదా సిబిల్ క్రెడిట్ స్కోరు కాదు.',
    noteEn:
      'This is an illustrative in-app score only. It is not an official bank or CIBIL credit score.',
  }

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-5 text-slate-900 ring-1 ring-inset ring-emerald-100">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Gauge className="h-5 w-5 text-emerald-600" />
            {tr.title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{tr.subtitle}</p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${info.color}`}
        >
          <BadgeCheck className="h-3.5 w-3.5" />
          {lang === 'te' ? info.te : info.en}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Score gauge */}
        <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 lg:col-span-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {tr.scoreLabel}
              </p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-slate-900">{score}</span>
                <span className="text-xs text-slate-500">/ 850</span>
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${info.color}`}
            >
              {tr.tierLabel}: {lang === 'te' ? info.te : info.en}
            </span>
          </div>

          {/* Progress bar */}
          <div className="mt-4">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all ${info.bar}`}
                style={{ width: `${Math.max(2, progressPct)}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>300</span>
              <span>575</span>
              <span>850</span>
            </div>
          </div>

          {/* Loan eligibility indicator */}
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-white p-3">
            <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">{tr.loanLabel}</p>
              <p className="text-sm font-semibold text-slate-900">
                {tr.loanUpTo} {formatRupees(info.loanCap)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">{tr.loanNote}</p>
            </div>
          </div>

          {/* Metrics used for the score */}
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="flex items-center gap-2 rounded-lg bg-white/70 p-2 text-xs text-slate-700 ring-1 ring-inset ring-emerald-100">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="min-w-0">
                {tr.completed}: <strong>{metrics.completedCount}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-white/70 p-2 text-xs text-slate-700 ring-1 ring-inset ring-emerald-100">
              <Wallet className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="min-w-0">
                {tr.revenue}: <strong>{formatRupees(metrics.totalRevenue)}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-white/70 p-2 text-xs text-slate-700 ring-1 ring-inset ring-emerald-100">
              <Sprout className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="min-w-0">
                {tr.listings}: <strong>{metrics.activeListings}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Tips */}
        <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Lightbulb className="h-4 w-4 text-emerald-600" />
            {tr.tipsTitle}
          </p>
          <ul className="mt-2 space-y-2 text-xs text-slate-700">
            {tr.tips.map((tip, i) => (
              <li key={tip.en} className="flex items-start gap-2">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-700">
                  {i + 1}
                </span>
                <span>{lang === 'te' ? tip.te : tip.en}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-white p-2 text-[11px] text-slate-500 ring-1 ring-inset ring-slate-200">
            <ClipboardList className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>
              {lang === 'te'
                ? 'కేవైసీ స్థితి'
                : 'KYC status'}
              :{' '}
              <strong className={kycVerified ? 'text-emerald-700' : 'text-amber-700'}>
                {kycVerified
                  ? lang === 'te'
                    ? 'ధృవీకరించబడింది'
                    : 'Verified'
                  : lang === 'te'
                  ? 'పూర్తి కాలేదు'
                  : 'Not complete'}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Illustrative note */}
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div className="space-y-1">
          <p className="font-semibold">{tr.noteTitle}</p>
          <p>{tr.noteTe}</p>
          <p>{tr.noteEn}</p>
        </div>
      </div>
    </section>
  )
}
