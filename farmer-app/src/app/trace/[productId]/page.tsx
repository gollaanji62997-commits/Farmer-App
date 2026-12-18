'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import {
  Sprout,
  ShieldCheck,
  BadgeCheck,
  QrCode,
  MapPin,
  Calendar,
  Tag,
  ArrowLeft,
  CheckCircle2,
  Leaf,
} from 'lucide-react'
import QrSvg from '@/components/common/QrSvg'
import { useI18nStore } from '@/stores/i18n-store'
import { useFarmerSettingsStore } from '@/stores/farmer-settings-store'
import { supabase } from '@/lib/supabase'
import { Product, ProductCategory } from '@/types'
import { formatCurrency, isValidUuid } from '@/lib/utils'

const CATEGORY_LABELS: Record<string, { en: string; te: string }> = {
  VEGETABLES: { en: 'Vegetables', te: 'కూరగాయలు' },
  FRUITS: { en: 'Fruits', te: 'పండ్లు' },
  DAIRY: { en: 'Dairy', te: 'పాల ఉత్పత్తులు' },
  MEAT: { en: 'Meat', te: 'మాంసం' },
  GRAINS: { en: 'Grains', te: 'ధాన్యాలు' },
  HERBS: { en: 'Herbs', te: 'మొక్కజాలం' },
  HONEY: { en: 'Honey', te: 'తేనె' },
  OTHER: { en: 'Other', te: 'ఇతర' },
}

async function fetchProduct(productId: string): Promise<Product | null> {
  if (!isValidUuid(productId)) return null
  const { data: crop, error } = await supabase
    .from('crops')
    .select('*')
    .eq('id', productId)
    .maybeSingle()
  if (error) {
    console.error('trace crop fetch error:', error)
    return null
  }
  if (!crop) return null
  const row = crop as Record<string, unknown>
  const created = row.created_at ? new Date(String(row.created_at)) : new Date()
  let farmerProfile: { full_name?: string; village?: string; phone?: string } | null = null
  if (typeof row.farmer_id === 'string' && isValidUuid(row.farmer_id)) {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, village, phone')
      .eq('id', row.farmer_id)
      .maybeSingle()
    if (profileError) console.error('trace farmer profile fetch error:', profileError)
    farmerProfile = profile
  }
  return {
    id: String(row.id),
    name: String(row.crop_name ?? row.name ?? 'Crop'),
    description: String(row.category ?? ''),
    category: (String(row.category ?? 'OTHER').toUpperCase() as ProductCategory),
    price: Number(row.price_per_kg ?? row.price ?? 0),
    quantityStock: Number(row.quantity_kg ?? row.quantity ?? 0),
    unit: 'kg',
    images: row.image_url ? [String(row.image_url)] : [],
    farmerId: typeof row.farmer_id === 'string' ? row.farmer_id : '',
    farmer: {
      id: typeof row.farmer_id === 'string' ? row.farmer_id : '',
      email: '',
      name: farmerProfile?.full_name || String(row.farmer_name ?? 'Farmer'),
      role: 'FARMER',
      phone: farmerProfile?.phone,
      address: String(row.location ?? farmerProfile?.village ?? ''),
      createdAt: created,
      updatedAt: created,
      isVerified: true,
      rating: 0,
      totalSales: 0,
      farmName: farmerProfile?.full_name || String(row.farmer_name ?? 'Farmer'),
    },
    isOrganic: false,
    isAvailable: true,
    rating: 0,
    totalReviews: 0,
    createdAt: created,
    updatedAt: created,
  }
}

export default function TraceProductPage() {
  const params = useParams<{ productId: string }>()
  const productId = typeof params?.productId === 'string' ? params.productId : ''
  const lang = useI18nStore((s) => s.lang)
  const setLang = useI18nStore((s) => s.setLang)
  const kycVerified = useFarmerSettingsStore((s) => s.kyc.verified)
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [traceUrl, setTraceUrl] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      try {
        const found = productId ? await fetchProduct(productId) : null
        if (active) setProduct(found)
      } catch (err) {
        console.error('trace load error:', err)
        if (active) setProduct(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [productId])

  useEffect(() => {
    if (typeof window !== 'undefined' && productId) {
      setTraceUrl(`${window.location.origin}/trace/${productId}`)
    }
  }, [productId])

  const harvestText = useMemo(() => {
    if (!product) return '—'
    const d = new Date(product.createdAt)
    if (isNaN(d.getTime())) return '—'
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  }, [product])

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f8fafc] flex items-center justify-center px-4">
        <p className="text-sm text-slate-500">{lang === 'te' ? 'లోడ్ అవుతోంది...' : 'Loading…'}</p>
      </main>
    )
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-[#f8fafc] flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <QrCode className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            {lang === 'te' ? 'ఉత్పత్తి కనుగొనబడలేదు' : 'Product not found'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {lang === 'te'
              ? 'ఈ QR కోడ్ సరిపోలే ఉత్పత్తిని ఈ పరికరంలో కనుగొనలేకపోయాం.'
              : 'We could not find a matching product for this QR code on this device.'}
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono break-all">{productId || '—'}</p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
          >
            <ArrowLeft className="h-4 w-4" />
            {lang === 'te' ? 'హోమ్‌కు వెళ్లండి' : 'Back to Home'}
          </Link>
        </div>
      </main>
    )
  }

  const category = CATEGORY_LABELS[product.category] ?? CATEGORY_LABELS.OTHER
  const categoryText = lang === 'te' ? category.te : category.en
  const farmName = product.farmer?.farmName || product.farmer?.name || 'FreshFarm'
  const farmerName = product.farmer?.name || 'Farmer'

  const journey = [
    {
      title: lang === 'te' ? 'పంట కోత' : 'Harvested',
      detail: harvestText,
    },
    {
      title: lang === 'te' ? 'రైతు ధృవీకరణ' : 'Farmer Verification',
      detail: kycVerified
        ? lang === 'te' ? 'KYC ధృవీకరించబడిన రైతు' : 'KYC verified farmer'
        : lang === 'te' ? 'KYC పెండింగ్‌లో ఉంది' : 'KYC pending',
    },
    {
      title: lang === 'te' ? 'నాణ్యత పరిశీలన' : 'Quality Check',
      detail: lang === 'te' ? 'ఫ్రెష్‌ఫార్మ్ ప్రామాణిక పరిశీలన' : 'FreshFarm quality standard',
    },
    {
      title: lang === 'te' ? 'ప్యాకింగ్ & డెలివరీ' : 'Packed & Ready',
      detail: lang === 'te' ? 'తాజాగా ప్యాక్ చేసి పంపిణీకి సిద్ధం' : 'Freshly packed for delivery',
    },
  ]

  return (
    <main className="min-h-screen bg-[#f8fafc] pb-12">
      <header className="border-b border-green-100 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="rounded-xl bg-green-600 p-2 text-white">
              <Sprout className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-bold text-slate-900 leading-tight">FreshFarm</p>
              <p className="text-[11px] text-slate-500">
                {lang === 'te' ? 'పంట ట్రేసబిలిటీ' : 'Farm-to-Fork Traceability'}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setLang(lang === 'te' ? 'en' : 'te')}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {lang === 'te' ? 'English' : 'తెలుగు'}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-6 px-4 pt-6">
        <div className="rounded-2xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-5 text-white shadow-sm">
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-white/15 p-2.5">
              <Leaf className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-green-100">
                {lang === 'te' ? 'ధృవీకరించబడిన ట్రేస్ రికార్డ్' : 'Verified Trace Record'}
              </p>
              <h1 className="mt-1 text-xl sm:text-2xl font-bold break-words">{product.name}</h1>
              <p className="mt-1 text-sm text-green-50 break-words">{product.description}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-5">
          <section className="md:col-span-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 flex items-center justify-center text-2xl">
                {product.images?.[0] ? (
                  <Image
                    src={product.images[0]}
                    alt={product.name}
                    width={80}
                    height={80}
                    unoptimized
                    className="h-20 w-20 object-cover"
                  />
                ) : (
                  <span aria-hidden="true">📦</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-bold text-green-700">
                  {formatCurrency(product.price)}
                  <span className="ml-1 text-xs font-normal text-slate-500">
                    / {product.unit}
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-500 font-mono break-all">ID: {product.id}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    <Tag className="h-3 w-3" /> {categoryText}
                  </span>
                  {kycVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      {lang === 'te' ? 'ధృవీకరించబడిన రైతు' : 'Verified Farmer'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {lang === 'te' ? 'KYC పెండింగ్' : 'KYC Pending'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> {lang === 'te' ? 'హార్వెస్ట్ తేదీ' : 'Harvest Date'}
                </p>
                <p className="mt-1 font-semibold text-slate-800">{harvestText}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 flex items-center gap-1">
                  <Sprout className="h-3.5 w-3.5" /> {lang === 'te' ? 'ఫార్మ్ పేరు' : 'Farm Name'}
                </p>
                <p className="mt-1 font-semibold text-slate-800 break-words">{farmName}</p>
                <p className="text-xs text-slate-500 break-words">{farmerName}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {lang === 'te' ? 'ఫార్మ్ ప్రాంతం' : 'Farm Region'}
                </p>
                <p className="mt-1 font-semibold text-slate-800 break-words">
                  {product.farmer?.address || '—'}
                </p>
              </div>
            </div>
          </section>

          <section className="md:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col items-center text-center">
            <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <QrCode className="h-4 w-4 text-green-600" />
              {lang === 'te' ? 'ట్రేస్ QR కోడ్' : 'Trace QR Code'}
            </p>
            <div className="mt-3 rounded-xl border border-slate-200 p-2">
              {traceUrl ? (
                <QrSvg value={traceUrl} size={180} title="Product trace QR" />
              ) : (
                <div className="h-[180px] w-[180px] flex items-center justify-center text-xs text-slate-400">
                  {lang === 'te' ? 'QR లోడ్ అవుతోంది…' : 'Loading QR…'}
                </div>
              )}
            </div>
            <p className="mt-3 text-[11px] text-slate-500 break-all">{traceUrl}</p>
            <p className="mt-1 text-xs text-slate-500">
              {lang === 'te'
                ? 'ఈ పేజీ లింక్‌ను భాగస్వామ్యం చేయవచ్చు.'
                : 'Share this page link with buyers to show product origin.'}
            </p>
          </section>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            {lang === 'te' ? 'ఫార్మ్ నుండి వినియోగదారునికి ప్రయాణం' : 'Farm-to-Fork Journey'}
          </h2>
          <ol className="space-y-3">
            {journey.map((step, idx) => (
              <li key={step.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800">
                    {idx + 1}. {step.title}
                  </p>
                  <p className="text-xs text-slate-500">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-green-700 hover:text-green-800"
          >
            <ArrowLeft className="h-4 w-4" />
            {lang === 'te' ? 'ఫ్రెష్‌ఫార్మ్ హోమ్‌కు వెళ్లండి' : 'Back to FreshFarm Home'}
          </Link>
        </div>
      </div>
    </main>
  )
}
