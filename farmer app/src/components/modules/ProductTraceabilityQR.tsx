'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Download, ExternalLink, Printer, QrCode, ShieldCheck, BadgeCheck } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import QrSvg from '@/components/common/QrSvg'
import { useI18nStore } from '@/stores/i18n-store'
import { useFarmerSettingsStore } from '@/stores/farmer-settings-store'
import { seedFarmer } from '@/stores/app-data-store'
import { Product } from '@/types'
import { formatCurrency } from '@/lib/utils'
import { encodeQr, qrToSvgMarkup } from '@/lib/qr'
import { notify } from '@/lib/notify'

interface ProductTraceabilityQRProps {
  product: Product | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export default function ProductTraceabilityQR({ product, open, onOpenChange }: ProductTraceabilityQRProps) {
  const lang = useI18nStore((s) => s.lang)
  const kycVerified = useFarmerSettingsStore((s) => s.kyc.verified)
  const [traceUrl, setTraceUrl] = useState('')

  useEffect(() => {
    if (typeof window === 'undefined' || !product) return
    setTraceUrl(`${window.location.origin}/trace/${product.id}`)
  }, [product, open])

  const matrix = useMemo(() => {
    if (!traceUrl) return null
    try {
      return encodeQr(traceUrl)
    } catch {
      return null
    }
  }, [traceUrl])

  if (!product) return null

  const farmName = product.farmer?.farmName || seedFarmer.farmName || 'FreshFarm'
  const harvestDate = new Date(product.createdAt)
  const harvestText = isNaN(harvestDate.getTime())
    ? '—'
    : harvestDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  const category = CATEGORY_LABELS[product.category] ?? CATEGORY_LABELS.OTHER
  const categoryText = lang === 'te' ? category.te : category.en

  const rows: { label: string; value: string }[] = [
    { label: lang === 'te' ? 'హార్వెస్ట్ తేదీ' : 'Harvest Date', value: harvestText },
    { label: lang === 'te' ? 'ఫార్మ్ పేరు' : 'Farm Name', value: farmName },
    { label: lang === 'te' ? 'వర్గం' : 'Category', value: categoryText },
    { label: lang === 'te' ? 'ధర' : 'Price', value: `${formatCurrency(product.price)} / ${product.unit}` },
  ]

  const handleDownload = () => {
    if (!matrix) return
    try {
      const svg = qrToSvgMarkup(matrix, { pixelSize: 720 })
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `freshfarm-trace-${product.id}.svg`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      notify(
        lang === 'te' ? 'QR కోడ్ డౌన్‌లోడ్ అయింది' : 'QR code downloaded',
        `freshfarm-trace-${product.id}.svg`,
        'success',
      )
    } catch {
      notify(
        lang === 'te' ? 'డౌన్‌లోడ్ విఫలమైంది' : 'Download failed',
        lang === 'te' ? 'మళ్లీ ప్రయత్నించండి.' : 'Please try again.',
        'error',
      )
    }
  }

  const handlePrint = () => {
    if (!matrix) return
    const svg = qrToSvgMarkup(matrix, { pixelSize: 300 })
    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>FreshFarm Trace QR — ${escapeHtml(product.name)}</title>
<style>
  body { font-family: Arial, "Noto Sans Telugu", sans-serif; color: #111827; padding: 32px; }
  h1 { color: #15803d; font-size: 22px; margin: 0 0 4px; }
  .sub { color: #6b7280; font-size: 12px; margin: 0 0 20px; }
  .card { display: flex; gap: 28px; align-items: flex-start; border: 1px solid #d1d5db; border-radius: 16px; padding: 24px; max-width: 720px; }
  .qr { flex-shrink: 0; border: 1px solid #e5e7eb; padding: 10px; border-radius: 12px; }
  .info h2 { margin: 0 0 10px; font-size: 18px; }
  .info p { margin: 4px 0; font-size: 13px; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; background: #dcfce7; color: #166534; font-size: 12px; font-weight: bold; }
  .link { margin-top: 12px; font-size: 11px; color: #4b5563; word-break: break-all; }
  @media print { body { padding: 12px; } }
</style>
</head>
<body>
  <h1>FreshFarm — Farm to Fork Traceability / పంట నుండి వినియోగదారునికి</h1>
  <p class="sub">Scan the QR code to view the public trace page. / ప్రజా ట్రేస్ పేజీ కోసం QR స్కాన్ చేయండి.</p>
  <div class="card">
    <div class="qr">${svg}</div>
    <div class="info">
      <h2>${escapeHtml(product.name)}</h2>
      <p><strong>Product ID:</strong> ${escapeHtml(product.id)}</p>
      <p><strong>Harvest Date:</strong> ${escapeHtml(harvestText)}</p>
      <p><strong>Farm Name:</strong> ${escapeHtml(farmName)}</p>
      <p><strong>KYC Status:</strong> ${kycVerified ? '<span class="badge">Verified Farmer</span>' : 'Not verified'}</p>
      <p><strong>Category:</strong> ${escapeHtml(category.en)}</p>
      <p><strong>Price:</strong> ₹${Number(product.price).toFixed(2)} / ${escapeHtml(product.unit)}</p>
      <p class="link">${escapeHtml(traceUrl)}</p>
    </div>
  </div>
  <script>window.onload = function () { window.focus(); window.print(); };</script>
</body>
</html>`
    const printWindow = window.open('', '_blank', 'width=900,height=700')
    if (!printWindow) {
      notify(
        lang === 'te' ? 'పాపప్ నిలిపివేయబడింది' : 'Popup blocked',
        lang === 'te' ? 'QR ప్రింట్ కోసం పాపప్‌లను అనుమతించండి.' : 'Allow popups to print the QR code.',
        'warning',
      )
      return
    }
    printWindow.document.open()
    printWindow.document.write(html)
    printWindow.document.close()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-green-600" />
            {lang === 'te' ? 'ఉత్పత్తి ట్రేసబిలిటీ QR' : 'Product Traceability QR'}
          </DialogTitle>
          <DialogDescription>
            {lang === 'te'
              ? 'వినియోగదారులు స్కాన్ చేసి పంట మూలం, తేదీ మరియు రైతు వివరాలు చూడవచ్చు.'
              : 'Buyers can scan this code to view the farm origin, harvest date and farmer details.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-green-100 bg-green-50/50 p-4">
            <div className="rounded-xl border border-green-200 bg-white p-2">
              {traceUrl ? (
                <QrSvg value={traceUrl} size={168} title={`Trace QR for ${product.name}`} />
              ) : (
                <div className="flex h-[168px] w-[168px] items-center justify-center text-xs text-gray-400">
                  Loading QR…
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="font-semibold text-gray-900 break-words">{product.name}</p>
              <p className="mt-1 text-xs text-gray-500 break-all">ID: {product.id}</p>
              <div className="mt-2 flex flex-wrap justify-center sm:justify-start gap-1.5">
                <Badge variant="secondary">{categoryText}</Badge>
                {kycVerified ? (
                  <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                    <BadgeCheck className="h-3 w-3 mr-1" />
                    {lang === 'te' ? 'ధృవీకరించబడిన రైతు' : 'KYC Verified'}
                  </Badge>
                ) : (
                  <Badge variant="outline">
                    <ShieldCheck className="h-3 w-3 mr-1" />
                    {lang === 'te' ? 'KYC పెండింగ్' : 'KYC Pending'}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {rows.map((row) => (
              <div key={row.label} className="rounded-lg bg-gray-50 p-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
                  {row.label}
                </p>
                <p className="mt-0.5 font-semibold text-gray-800 break-words">{row.value}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleDownload} disabled={!matrix}>
              <Download className="h-4 w-4 mr-1.5" />
              {lang === 'te' ? 'QR డౌన్‌లోడ్' : 'Download QR'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handlePrint} disabled={!matrix}>
              <Printer className="h-4 w-4 mr-1.5" />
              {lang === 'te' ? 'QR ప్రింట్' : 'Print QR'}
            </Button>
            <Link
              href={`/trace/${product.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-md bg-green-600 px-3 h-9 text-sm font-medium text-white hover:bg-green-700"
            >
              <ExternalLink className="h-4 w-4 mr-1.5" />
              {lang === 'te' ? 'ట్రేస్ పేజీ తెరవండి' : 'Open Trace Page'}
            </Link>
          </div>

          <p className="text-[11px] text-gray-500 break-all">
            {lang === 'te' ? 'పబ్లిక్ లింక్:' : 'Public link:'} {traceUrl || '…'}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
