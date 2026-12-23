'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Search,
  Camera,
  Volume2,
  X,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'

type Lang = 'te' | 'en'

type BatchEntry = {
  batchCode: string
  status: 'VERIFIED' | 'EXPIRED' | 'COUNTERFEIT'
  brand: string
  productName: string
  mrp: number
  mfgDate: string
  expiryDate: string
  dosageHint: string
  reason?: string
}

const REGISTRY: BatchEntry[] = [
  { batchCode: 'BATCH-IN-2026A', status: 'VERIFIED', brand: 'Syngenta', productName: 'Saaho (TO-3251) Hybrid Tomato Seeds', mrp: 950, mfgDate: '2026-01-15', expiryDate: '2027-01-15', dosageHint: '1 pack / acre' },
  { batchCode: 'BATCH-IN-2026B', status: 'VERIFIED', brand: 'Mahyco', productName: 'CSH 24 MF Jowar Seeds', mrp: 480, mfgDate: '2026-02-10', expiryDate: '2027-02-10', dosageHint: '1 bag (4 kg) / acre' },
  { batchCode: 'BATCH-IN-2026C', status: 'VERIFIED', brand: 'Bayer', productName: 'Confidor (Imidacloprid 17.8% SL)', mrp: 420, mfgDate: '2026-01-20', expiryDate: '2027-01-20', dosageHint: '1 bottle (250 ml) / acre' },
  { batchCode: 'BATCH-IN-2026D', status: 'VERIFIED', brand: 'Syngenta', productName: 'Amistar Top Fungicide', mrp: 680, mfgDate: '2026-02-05', expiryDate: '2027-02-05', dosageHint: '1 bottle (200 ml) / acre' },
  { batchCode: 'BATCH-IN-2026E', status: 'VERIFIED', brand: 'IFFCO', productName: 'Nano Urea Liquid', mrp: 225, mfgDate: '2026-01-30', expiryDate: '2027-01-30', dosageHint: '1 bottle (500 ml) / acre' },
  { batchCode: 'BATCH-IN-2026F', status: 'VERIFIED', brand: 'Coromandel', productName: 'Gromor 14-35-14 NPK', mrp: 1470, mfgDate: '2026-02-15', expiryDate: '2027-02-15', dosageHint: '1 bag / acre' },
  { batchCode: 'EXP-2023-1122', status: 'EXPIRED', brand: 'Generic', productName: 'Expired Pesticide Batch', mrp: 300, mfgDate: '2023-01-01', expiryDate: '2024-01-01', dosageHint: '-', reason: 'Expired product. Do not use.' },
  { batchCode: 'FAKE-2026-0001', status: 'COUNTERFEIT', brand: 'Unknown', productName: 'Counterfeit / Fake Batch', mrp: 0, mfgDate: '-', expiryDate: '-', dosageHint: '-', reason: 'Known counterfeit batch. Report to authorities.' },
]

const HISTORY_KEY = 'ff_verify_history'
const REPORTS_KEY = 'ff_fake_reports'

const DEMO_CODES = ['BATCH-IN-2026A', 'EXP-2023-1122', 'FAKE-2026-0001']

export default function VerifyProductsPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [code, setCode] = useState('')
  const [result, setResult] = useState<BatchEntry | 'UNVERIFIED' | null>(null)
  const [checkedCode, setCheckedCode] = useState('')
  const [history, setHistory] = useState<{ code: string; status: string; createdAt: string }[]>([])

  const [reportOpen, setReportOpen] = useState(false)
  const [reportShop, setReportShop] = useState('')
  const [reportVillage, setReportVillage] = useState('')
  const [reportBatch, setReportBatch] = useState('')
  const [reportNotes, setReportNotes] = useState('')

  const fileRef = useRef<HTMLInputElement>(null)

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setHistory(parsed)
      }
    } catch {
      setHistory([])
    }
  }, [])

  const checkCode = (input: string) => {
    const trimmed = input.trim().toUpperCase()
    if (!trimmed) return
    const entry = REGISTRY.find((r) => r.batchCode.toUpperCase() === trimmed)
    const res = entry || 'UNVERIFIED'
    setResult(res)
    setCheckedCode(trimmed)
    const status = entry ? entry.status : 'UNVERIFIED'
    const histItem = { code: trimmed, status, createdAt: new Date().toISOString() }
    setHistory((prev) => {
      const next = [histItem, ...prev].slice(0, 5)
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  const speak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !result) return
    try {
      window.speechSynthesis.cancel()
      let text = ''
      if (result === 'UNVERIFIED') {
        text = t('ఈ బ్యాచ్ కనుగొనబడలేదు. డీలర్‌ను అడగండి.', 'Batch not found. Ask your dealer.')
      } else {
        const r = result as BatchEntry
        if (r.status === 'VERIFIED') {
          text = t(`అసలైన ఉత్పత్తి. ${r.brand} ${r.productName}.`, `Original product. ${r.brand} ${r.productName}.`)
        } else {
          text = t(`జాగ్రత్త! ${r.reason}`, `Warning! ${r.reason}`)
        }
      }
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      window.speechSynthesis.speak(u)
    } catch {
      // ignore
    }
  }

  const openReport = () => {
    setReportBatch(checkedCode)
    setReportOpen(true)
  }

  const submitReport = () => {
    try {
      const raw = localStorage.getItem(REPORTS_KEY)
      const list = raw ? JSON.parse(raw) : []
      list.push({ shop: reportShop, village: reportVillage, batchCode: reportBatch, notes: reportNotes, createdAt: new Date().toISOString() })
      localStorage.setItem(REPORTS_KEY, JSON.stringify(list))
    } catch {
      // ignore
    }
    setReportOpen(false)
    setReportShop(''); setReportVillage(''); setReportBatch(''); setReportNotes('')
    alert(t('ఫిర్యాదు సమర్పించబడింది.', 'Report submitted.'))
  }

  const statusBadge = (status: string) => {
    if (status === 'VERIFIED') return 'bg-emerald-100 text-emerald-700'
    if (status === 'EXPIRED' || status === 'COUNTERFEIT') return 'bg-red-100 text-red-700'
    return 'bg-amber-100 text-amber-700'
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
            <p className="text-sm font-extrabold text-gray-900">Check Original</p>
            <p className="text-[10px] text-gray-500">నకిలీ గుర్తింపు</p>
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
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t('బ్యాచ్ కోడ్ వేయండి (BATCH-IN-2026A)', 'Enter batch code (BATCH-IN-2026A)')}
              className="w-full h-12 rounded-xl border border-gray-200 pl-10 pr-3 text-gray-900"
            />
          </div>
          <button
            type="button"
            onClick={() => checkCode(code)}
            className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold"
          >
            {t('చెక్ చేయండి', 'Check Now')}
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex-1 h-11 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-bold inline-flex items-center justify-center gap-1"
            >
              <Camera className="h-4 w-4" /> 📷 {t('ప్యాకెట్ స్కాన్', 'Scan Packet QR')}
            </button>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" />
          </div>

          <div className="flex flex-wrap gap-2">
            {DEMO_CODES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => { setCode(c); checkCode(c) }}
                className="px-3 py-1.5 rounded-full bg-gray-100 text-xs font-bold text-gray-700"
              >
                {c === DEMO_CODES[0] ? t('Valid Code', 'Try Valid Code') : c === DEMO_CODES[1] ? t('Expired Code', 'Try Expired Code') : t('Fake Code', 'Try Fake/Unknown Code')}
              </button>
            ))}
          </div>
        </div>

        <p className="text-[10px] text-gray-400 text-center">
          Prototype Registry: Demo batch database for testing. Live brand verification connects to manufacturer/government QR APIs.
        </p>

        {/* Result card */}
        {result && (
          <div className={`rounded-2xl p-5 shadow-sm border space-y-3 ${
            result === 'UNVERIFIED'
              ? 'bg-amber-50 border-amber-200'
              : (result as BatchEntry).status === 'VERIFIED'
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-red-50 border-red-200'
          }`}>
            {result === 'UNVERIFIED' ? (
              <>
                <div className="flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="h-5 w-5" />
                  <p className="font-extrabold">{t('బ్యాచ్ కనుగొనబడలేదు', 'Batch Not Found / Unverified')}</p>
                </div>
                <p className="text-sm text-amber-800">{t('డీలర్‌ను అడగండి, GST బిల్ తీసుకోండి.', 'Ask dealer for GST bill and verify before paying.')}</p>
              </>
            ) : (result as BatchEntry).status === 'VERIFIED' ? (
              <>
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                  <p className="font-extrabold">{t('అసలైన ఉత్పత్తి', 'Original Product')}</p>
                </div>
                <div className="text-sm text-emerald-900 space-y-1">
                  <p><span className="font-bold">{t('బ్రాండ్', 'Brand')}:</span> {(result as BatchEntry).brand}</p>
                  <p><span className="font-bold">{t('ఉత్పత్తి', 'Product')}:</span> {(result as BatchEntry).productName}</p>
                  <p><span className="font-bold">MRP:</span> ₹{(result as BatchEntry).mrp}</p>
                  <p><span className="font-bold">{t('మ్యాన్యుఫాక్చర్', 'Mfg')}:</span> {(result as BatchEntry).mfgDate}</p>
                  <p><span className="font-bold">{t('ఎక్స్పైరీ', 'Expiry')}:</span> {(result as BatchEntry).expiryDate}</p>
                  <p><span className="font-bold">{t('డోసేజ్', 'Dosage')}:</span> {(result as BatchEntry).dosageHint}</p>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-red-700">
                  <AlertTriangle className="h-5 w-5" />
                  <p className="font-extrabold">{t('జాగ్రత్త! ఇది వాడకండి', 'Warning! Do NOT Use')}</p>
                </div>
                <p className="text-sm text-red-800">{(result as BatchEntry).reason}</p>
              </>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={speak}
                className="inline-flex items-center gap-2 text-sm font-bold text-gray-700"
              >
                <Volume2 className="h-4 w-4" /> 🔊 {t('వినండి', 'Listen')}
              </button>
              {result !== 'UNVERIFIED' && (result as BatchEntry).status !== 'VERIFIED' && (
                <button
                  type="button"
                  onClick={openReport}
                  className="inline-flex items-center gap-2 text-sm font-bold text-red-600"
                >
                  {t('ఫిర్యాదు చేయండి', 'Report Fake Dealer')}
                </button>
              )}
              {result === 'UNVERIFIED' && (
                <button
                  type="button"
                  onClick={openReport}
                  className="inline-flex items-center gap-2 text-sm font-bold text-red-600"
                >
                  {t('ఫిర్యాదు చేయండి', 'Report Fake Dealer')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* History */}
        {history.length > 0 && (
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-2">
            <p className="text-sm font-bold text-gray-900">{t('ఇటీవలి చెక్స్', 'Recent Checks')}</p>
            {history.map((h, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2 text-xs">
                <span className="font-bold text-gray-900">{h.code}</span>
                <span className={`px-2 py-0.5 rounded-full font-bold ${statusBadge(h.status)}`}>{h.status}</span>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Report modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('ఫిర్యాదు', 'Report Fake Dealer')}</p>
              <button type="button" onClick={() => setReportOpen(false)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input value={reportShop} onChange={(e) => setReportShop(e.target.value)} placeholder={t('షాపు పేరు', 'Shop Name')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={reportVillage} onChange={(e) => setReportVillage(e.target.value)} placeholder={t('గ్రామం/పట్టణం', 'Village/Town')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={reportBatch} onChange={(e) => setReportBatch(e.target.value)} placeholder={t('బ్యాచ్ కోడ్', 'Batch Code')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={reportNotes} onChange={(e) => setReportNotes(e.target.value)} placeholder={t('నోట్స్', 'Notes')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <button type="button" onClick={submitReport} className="w-full h-11 rounded-full bg-red-600 text-white font-bold">
              {t('సబ్మిట్', 'Submit')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}