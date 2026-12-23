'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  RefreshCw,
  Shield,
  AlertTriangle,
  Flag,
  CheckCircle2,
  Trash2,
  X,
} from 'lucide-react'

type Lang = 'te' | 'en'

const ORDERS_KEY = 'ff_orders_v2'
const DISPUTES_KEY = 'ff_disputes'
const FAKE_REPORTS_KEY = 'ff_fake_reports'
const FLAGGED_AUCTIONS_KEY = 'ff_flagged_auctions'
const FLAGGED_VIDEOS_KEY = 'ff_flagged_videos'
const AUCTIONS_KEY = 'ff_auctions'
const AUDIT_KEY = 'ff_admin_audit'

const SAMPLE_DISPUTES = [
  { orderId: 'FF-2026-1042', reason: 'Weight mismatch on delivery', createdAt: new Date().toISOString(), resolved: false },
]
const SAMPLE_FAKE = [
  { shop: 'Sri Sai Agro', village: 'Madanapalle', batchCode: 'FAKE-2026-0001', notes: 'Suspicious packaging', createdAt: new Date().toISOString(), status: 'Open' },
]
const SAMPLE_FLAGGED_AUCTIONS = [
  { lotId: 'seed-auction-1', reason: 'Suspicious listing reported by buyer', createdAt: new Date().toISOString(), status: 'Open' },
]
export default function AdminPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [tab, setTab] = useState<'overview' | 'disputes' | 'fake' | 'auctions' | 'videos'>('overview')
  const [orders, setOrders] = useState<any[]>([])
  const [disputes, setDisputes] = useState<any[]>([])
  const [fakeReports, setFakeReports] = useState<any[]>([])
  const [flaggedAuctions, setFlaggedAuctions] = useState<any[]>([])
  const [flaggedVideos, setFlaggedVideos] = useState<any[]>([])
  const [audit, setAudit] = useState<any[]>([])
  const [confirm, setConfirm] = useState<{ type: string; id: string } | null>(null)

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  const loadAll = () => {
    const safe = (key: string) => {
      try {
        const raw = localStorage.getItem(key)
        const parsed = raw ? JSON.parse(raw) : []
        return Array.isArray(parsed) ? parsed : []
      } catch {
        return []
      }
    }
    setOrders(safe(ORDERS_KEY))
    setDisputes(safe(DISPUTES_KEY))
    setFakeReports(safe(FAKE_REPORTS_KEY))
    setFlaggedAuctions(safe(FLAGGED_AUCTIONS_KEY))
    setFlaggedVideos(safe(FLAGGED_VIDEOS_KEY))
    setAudit(safe(AUDIT_KEY))
  }

  useEffect(() => {
    loadAll()
  }, [])

  const addAudit = (action: string, target: string) => {
    const entry = { action, target, timestamp: new Date().toLocaleTimeString('en-IN', { hour12: false }) }
    setAudit((prev) => {
      const next = [entry, ...prev].slice(0, 50)
      try {
        localStorage.setItem(AUDIT_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  const persistOrders = (next: any[]) => {
    setOrders(next)
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const persistDisputes = (next: any[]) => {
    setDisputes(next)
    try {
      localStorage.setItem(DISPUTES_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const persistFake = (next: any[]) => {
    setFakeReports(next)
    try {
      localStorage.setItem(FAKE_REPORTS_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const persistFlaggedAuctions = (next: any[]) => {
    setFlaggedAuctions(next)
    try {
      localStorage.setItem(FLAGGED_AUCTIONS_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const persistFlaggedVideos = (next: any[]) => {
    setFlaggedVideos(next)
    try {
      localStorage.setItem(FLAGGED_VIDEOS_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const loadSamples = () => {
    if (disputes.length === 0) persistDisputes(SAMPLE_DISPUTES)
    if (fakeReports.length === 0) persistFake(SAMPLE_FAKE)
    if (flaggedAuctions.length === 0) persistFlaggedAuctions(SAMPLE_FLAGGED_AUCTIONS)
    addAudit('Loaded sample alerts', 'all')
  }

  // KPIs
  const totalVolume = orders.reduce((s, o) => s + (o.totalAmount || 0), 0)
  const disputedOrders = orders.filter((o) => o.status === 'Disputed / Frozen')
  const disputedVolume = disputedOrders.reduce((s, o) => s + (o.totalAmount || 0), 0) + disputes.filter((d) => !d.resolved).length * 0
  const fakeCount = fakeReports.length
  const flaggedCount = flaggedAuctions.length + flaggedVideos.length

  // Actions
  const resolveDisputeRelease = (orderId: string) => {
    const nextOrders = orders.map((o) => {
      if (o.id !== orderId) return o
      const entry = { status: 'Delivered', timestamp: new Date().toISOString(), note: 'Admin released payment to farmer.' }
      return { ...o, status: 'Delivered', timeline: [...(o.timeline || []), entry] }
    })
    persistOrders(nextOrders)
    const nextDisputes = disputes.map((d) => (d.orderId === orderId ? { ...d, resolved: true, resolution: 'Released to farmer' } : d))
    persistDisputes(nextDisputes)
    addAudit('Released payment to farmer', orderId)
    setConfirm(null)
  }

  const resolveDisputeRefund = (orderId: string) => {
    const nextOrders = orders.map((o) => {
      if (o.id !== orderId) return o
      const entry = { status: 'Refunded', timestamp: new Date().toISOString(), note: 'Admin refunded to buyer.' }
      return { ...o, status: 'Refunded', timeline: [...(o.timeline || []), entry] }
    })
    persistOrders(nextOrders)
    const nextDisputes = disputes.map((d) => (d.orderId === orderId ? { ...d, resolved: true, resolution: 'Refunded to buyer' } : d))
    persistDisputes(nextDisputes)
    addAudit('Refunded to buyer', orderId)
    setConfirm(null)
  }

  const escalateFake = (idx: number) => {
    const next = fakeReports.map((r, i) => (i === idx ? { ...r, status: 'Escalated' } : r))
    persistFake(next)
    addAudit('Escalated fake dealer report', fakeReports[idx]?.batchCode || '')
  }

  const dismissFake = (idx: number) => {
    const next = fakeReports.map((r, i) => (i === idx ? { ...r, status: 'Reviewed' } : r))
    persistFake(next)
    addAudit('Dismissed fake dealer report', fakeReports[idx]?.batchCode || '')
  }

  const removeAuctionFlag = (idx: number) => {
    const lotId = flaggedAuctions[idx]?.lotId
    // remove from auctions if present
    try {
      const raw = localStorage.getItem(AUCTIONS_KEY)
      const list = raw ? JSON.parse(raw) : []
      if (Array.isArray(list)) {
        const next = list.filter((l: any) => l.id !== lotId)
        localStorage.setItem(AUCTIONS_KEY, JSON.stringify(next))
      }
    } catch {
      // ignore
    }
    const next = flaggedAuctions.map((r, i) => (i === idx ? { ...r, status: 'Removed' } : r))
    persistFlaggedAuctions(next)
    addAudit('Removed flagged auction', lotId || '')
  }

  const dismissAuctionFlag = (idx: number) => {
    const next = flaggedAuctions.map((r, i) => (i === idx ? { ...r, status: 'Dismissed' } : r))
    persistFlaggedAuctions(next)
    addAudit('Dismissed auction flag', flaggedAuctions[idx]?.lotId || '')
  }

  const clearVideoFlag = (idx: number) => {
    const next = flaggedVideos.map((r, i) => (i === idx ? { ...r, status: 'Cleared' } : r))
    persistFlaggedVideos(next)
    addAudit('Cleared video flag', flaggedVideos[idx]?.videoId || '')
  }

  const reviewVideoFlag = (idx: number) => {
    const next = flaggedVideos.map((r, i) => (i === idx ? { ...r, status: 'Under Review' } : r))
    persistFlaggedVideos(next)
    addAudit('Marked video under review', flaggedVideos[idx]?.videoId || '')
  }

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-gray-900">
      <header className="sticky top-0 z-30 bg-[#1E293B] text-white">
        <div className="flex items-center justify-between px-4 py-3 max-w-4xl mx-auto">
          <button type="button" onClick={() => router.push('/')} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="text-sm font-extrabold">Admin Command Center</p>
            <p className="text-[10px] text-white/70">అడ్మిన్ కంట్రోల్ రూమ్</p>
          </div>
          <button type="button" onClick={loadAll} className="h-9 px-3 rounded-full border border-white/20 text-xs font-bold inline-flex items-center gap-1">
            <RefreshCw className="h-3 w-3" /> {t('రిఫ్రెష్', 'Refresh Live Data')}
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-5">
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
          Local Command Center: Monitoring live browser data (orders, disputes, fraud reports, flagged listings). For multi-user production, connect these actions to a secure backend database.
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100">
            <p className="text-[10px] font-bold text-gray-500">{t('మొత్తం ఆర్డర్లు & ఎస్క్రో వాల్యూ', 'Total Orders & Escrow Volume')}</p>
            <p className="text-lg font-extrabold text-gray-900">₹{totalVolume.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100">
            <p className="text-[10px] font-bold text-gray-500">{t('డిస్ప్యూట్స్', 'Active Disputes / Frozen')}</p>
            <p className="text-lg font-extrabold text-red-600">₹{disputedVolume.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100">
            <p className="text-[10px] font-bold text-gray-500">{t('నకిలీ రిపోర్ట్స్', 'Fake Product Reports')}</p>
            <p className="text-lg font-extrabold text-amber-600">{fakeCount}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100">
            <p className="text-[10px] font-bold text-gray-500">{t('ఫ్లాగ్డ్', 'Flagged Auctions & Videos')}</p>
            <p className="text-lg font-extrabold text-amber-600">{flaggedCount}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(['overview', 'disputes', 'fake', 'auctions', 'videos'] as const).map((tb) => (
            <button key={tb} type="button" onClick={() => setTab(tb)} className={`shrink-0 px-3 py-2 rounded-full text-xs font-bold border ${tab === tb ? 'bg-[#1E293B] text-white border-[#1E293B]' : 'bg-white text-gray-700 border-gray-200'}`}>
              {tb === 'overview' ? t('ఓవర్వ్యూ', 'Overview') : tb === 'disputes' ? t('ఎస్క్రో డిస్ప్యూట్స్', 'Escrow Disputes') : tb === 'fake' ? t('నకిలీ డీలర్స్', 'Fake Dealer Reports') : tb === 'auctions' ? t('ఫ్లాగ్డ్ వేలాలు', 'Flagged Auctions') : t('ఫ్లాగ్డ్ వీడియోలు', 'Flagged Videos')}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={loadSamples} className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700">
            {t('సాంపుల్ అలర్ట్స్ లోడ్', 'Load Sample Alerts')}
          </button>
        </div>

        {/* Overview */}
        {tab === 'overview' && (
          <div className="space-y-3">
            <p className="text-sm font-bold text-gray-900">{t('ఇప్పుడు చర్య అవసరం', 'Action Needed Now')}</p>
            {disputedOrders.map((o) => (
              <div key={o.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100">
                <p className="text-sm font-bold text-red-600">{o.id} • {o.crop} • ₹{o.totalAmount}</p>
                <p className="text-xs text-gray-500">{o.buyerName} / {o.farmerName} • {o.status}</p>
              </div>
            ))}
            {fakeReports.filter((r) => r.status !== 'Reviewed').map((r, i) => (
              <div key={i} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100">
                <p className="text-sm font-bold text-amber-700">{r.shop} • {r.village}</p>
                <p className="text-xs text-gray-500">{r.batchCode} • {r.notes}</p>
              </div>
            ))}
            {disputedOrders.length === 0 && fakeReports.length === 0 && (
              <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                {t('అలర్ట్స్ లేవు.', 'No alerts.')}
              </div>
            )}

            {/* Audit log */}
            <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-2">
              <p className="text-sm font-bold text-gray-900">{t('ఆడిట్ లాగ్', 'Admin Audit Log')}</p>
              {audit.slice(0, 10).map((a, i) => (
                <div key={i} className="text-xs text-gray-600 flex items-center gap-2">
                  <span className="font-mono text-gray-400">{a.timestamp}</span>
                  <span className="font-bold">{a.action}</span>
                  <span className="text-gray-400">• {a.target}</span>
                </div>
              ))}
              {audit.length === 0 && <p className="text-xs text-gray-400">{t('లాగ్స్ లేవు.', 'No logs.')}</p>}
            </div>
          </div>
        )}

        {/* Escrow disputes */}
        {tab === 'disputes' && (
          <div className="space-y-3">
            {orders.filter((o) => o.status === 'Disputed / Frozen' || disputes.some((d) => d.orderId === o.id)).map((o) => {
              const disp = disputes.find((d) => d.orderId === o.id)
              return (
                <div key={o.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-extrabold text-gray-900">{o.id}</p>
                      <p className="text-xs text-gray-500">{o.crop} • ₹{o.totalAmount} • {o.buyerName} / {o.farmerName}</p>
                      <p className="text-xs text-gray-500">Escrow Ref: {o.escrowRefId}</p>
                      {disp && <p className="text-xs text-red-600">{t('కారణం', 'Reason')}: {disp.reason}</p>}
                    </div>
                    <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-red-100 text-red-700">{o.status}</span>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { setConfirm({ type: 'release', id: o.id }) }} className="flex-1 h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold">
                      {t('రైతుకు చెల్లింపు విడుదల', 'Release Payment to Farmer')}
                    </button>
                    <button type="button" onClick={() => { setConfirm({ type: 'refund', id: o.id }) }} className="flex-1 h-10 rounded-full bg-[#2563EB] text-white text-xs font-bold">
                      {t('కొనుగోలుదారుకు రీఫండ్', 'Refund to Buyer')}
                    </button>
                  </div>
                </div>
              )
            })}
            {orders.filter((o) => o.status === 'Disputed / Frozen' || disputes.some((d) => d.orderId === o.id)).length === 0 && (
              <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                {t('డిస్ప్యూట్స్ లేవు.', 'No disputes.')}
              </div>
            )}
          </div>
        )}

        {/* Fake dealer reports */}
        {tab === 'fake' && (
          <div className="space-y-3">
        
            {fakeReports.map((r, i) => (
              <div key={i} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">{r.shop}</p>
                    <p className="text-xs text-gray-500">{r.village} • {r.batchCode}</p>
                    <p className="text-xs text-gray-500">{r.notes}</p>
                    <p className="text-[10px] text-gray-400">{r.createdAt}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${r.status === 'Escalated' ? 'bg-red-100 text-red-700' : r.status === 'Reviewed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{r.status || 'Open'}</span>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => escalateFake(i)} className="flex-1 h-9 rounded-full bg-red-600 text-white text-xs font-bold">
                    {t('ఎస్కలేట్', 'Escalate to Dept.')}
                  </button>
                  <button type="button" onClick={() => dismissFake(i)} className="flex-1 h-9 rounded-full border border-gray-200 text-gray-700 text-xs font-bold">
                    {t('రివ్యూ / డిస్మిస్', 'Mark Reviewed')}
                  </button>
                </div>
              </div>
            ))}
            {fakeReports.length === 0 && (
              <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                {t('రిపోర్ట్స్ లేవు.', 'No reports.')}
              </div>
            )}
          </div>
        )}

        {/* Flagged auctions */}
        {tab === 'auctions' && (
          <div className="space-y-3">
            {flaggedAuctions.map((r, i) => (
              <div key={i} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">{r.lotId}</p>
                    <p className="text-xs text-gray-500">{r.reason}</p>
                    <p className="text-[10px] text-gray-400">{r.createdAt}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${r.status === 'Removed' ? 'bg-red-100 text-red-700' : r.status === 'Dismissed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{r.status || 'Open'}</span>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => removeAuctionFlag(i)} className="flex-1 h-9 rounded-full bg-red-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1">
                    <Trash2 className="h-3 w-3" /> {t('తొలగించు', 'Remove Listing')}
                  </button>
                  <button type="button" onClick={() => dismissAuctionFlag(i)} className="flex-1 h-9 rounded-full border border-gray-200 text-gray-700 text-xs font-bold">
                    {t('డిస్మిస్', 'Dismiss Flag')}
                  </button>
                </div>
              </div>
            ))}
            {flaggedAuctions.length === 0 && (
              <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                {t('ఫ్లాగ్స్ లేవు.', 'No flags.')}
              </div>
            )}
          </div>
        )}

        {/* Flagged videos */}
        {tab === 'videos' && (
          <div className="space-y-3">
            {flaggedVideos.map((r, i) => (
              <div key={i} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">{r.videoId}</p>
                    <p className="text-xs text-gray-500">{r.reason}</p>
                    <p className="text-[10px] text-gray-400">{r.createdAt}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${r.status === 'Cleared' ? 'bg-emerald-100 text-emerald-700' : r.status === 'Under Review' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-700'}`}>{r.status || 'Flagged'}</span>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => clearVideoFlag(i)} className="flex-1 h-9 rounded-full bg-[#16A34A] text-white text-xs font-bold">
                    {t('క్లియర్', 'Mark Cleared')}
                  </button>
                  <button type="button" onClick={() => reviewVideoFlag(i)} className="flex-1 h-9 rounded-full border border-gray-200 text-gray-700 text-xs font-bold">
                    {t('రివ్యూలో', 'Mark Under Review')}
                  </button>
                </div>
              </div>
            ))}
            {flaggedVideos.length === 0 && (
              <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
                {t('ఫ్లాగ్స్ లేవు.', 'No flags.')}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Confirm modal */}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('నిర్ధారణ', 'Confirm')}</p>
              <button type="button" onClick={() => setConfirm(null)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600">
              {confirm.type === 'release' ? t('రైతుకు చెల్లింపు విడుదల చేయాలా?', 'Release payment to farmer?') : t('కొనుగోలుదారుకు రీఫండ్ చేయాలా?', 'Refund to buyer?')}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirm(null)} className="flex-1 h-10 rounded-full border border-gray-200 text-gray-700 text-xs font-bold">
                {t('రద్దు', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirm.type === 'release') resolveDisputeRelease(confirm.id)
                  else resolveDisputeRefund(confirm.id)
                }}
                className="flex-1 h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold"
              >
                {t('నిర్ధారించు', 'Confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
