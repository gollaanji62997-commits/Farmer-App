'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Plus,
  Shield,
  Flag,
  Clock,
  Gavel,
  X,
  Image as ImageIcon,
  Video,
  CheckCircle2,
} from 'lucide-react'

type Lang = 'te' | 'en'

type Bid = { amount: number; buyerName: string; time: string }

type AuctionLot = {
  id: string
  crop: string
  variety: string
  quantityKg: number
  startingPrice: number
  currentBid: number
  bidderCount: number
  endTime: string
  status: 'Live' | 'Sold — Escrow Pending'
  farmerName: string
  farmerTrust: string
  village: string
  proofTop: string
  proofBottom: string
  proofCloseup: string
  proofVideo?: string
  capturedAt: string
  bids: Bid[]
  winner?: string
}

type Flagged = { lotId: string; reason: string; createdAt: string }

const AUCTIONS_KEY = 'ff_auctions'
const FLAGGED_KEY = 'ff_flagged_auctions'

const SEED: AuctionLot[] = [
  {
    id: 'seed-auction-1',
    crop: 'Tomato',
    variety: 'Grade A Hybrid',
    quantityKg: 500,
    startingPrice: 18,
    currentBid: 22,
    bidderCount: 3,
    endTime: new Date(Date.now() + 1000 * 60 * 45).toISOString(),
    status: 'Live',
    farmerName: 'Ramesh Reddy',
    farmerTrust: '4.8★ • 12 Verified Sales',
    village: 'Madanapalle',
    proofTop: '🍅',
    proofBottom: '📦',
    proofCloseup: '🔍',
    capturedAt: `Captured Time: ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} • ${new Date().toLocaleDateString('en-IN')} • Madanapalle`,
    bids: [],
  },
  {
    id: 'seed-auction-2',
    crop: 'Onion',
    variety: 'Nashik Red',
    quantityKg: 800,
    startingPrice: 20,
    currentBid: 24,
    bidderCount: 5,
    endTime: new Date(Date.now() + 1000 * 60 * 90).toISOString(),
    status: 'Live',
    farmerName: 'Lakshmi Devi',
    farmerTrust: '4.9★ • 20 Verified Sales',
    village: 'Kurnool',
    proofTop: '🧅',
    proofBottom: '📦',
    proofCloseup: '🔍',
    capturedAt: `Captured Time: ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} • ${new Date().toLocaleDateString('en-IN')} • Kurnool`,
    bids: [],
  },
]

export default function AuctionPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [lots, setLots] = useState<AuctionLot[]>([])
  const [tab, setTab] = useState<'all' | 'mine' | 'bids'>('all')
  const [user, setUser] = useState<{ name?: string; role?: string; village?: string } | null>(null)
  const [now, setNow] = useState(Date.now())

  // modals
  const [createOpen, setCreateOpen] = useState(false)
  const [bidLot, setBidLot] = useState<AuctionLot | null>(null)
  const [bidAmount, setBidAmount] = useState('')
  const [bidError, setBidError] = useState('')
  const [escrowOpen, setEscrowOpen] = useState(false)
  const [proofLot, setProofLot] = useState<AuctionLot | null>(null)
  const [proofView, setProofView] = useState<'top' | 'bottom' | 'closeup' | 'video'>('top')

  // create form
  const [cCrop, setCCrop] = useState('')
  const [cVariety, setCVariety] = useState('')
  const [cQty, setCQty] = useState('')
  const [cStart, setCStart] = useState('')
  const [cTop, setCTop] = useState('')
  const [cBottom, setCBottom] = useState('')
  const [cCloseup, setCCloseup] = useState('')
  const [cVideo, setCVideo] = useState('')
  const [cError, setCError] = useState('')

  const fileTopRef = useRef<HTMLInputElement>(null)
  const fileBottomRef = useRef<HTMLInputElement>(null)
  const fileCloseupRef = useRef<HTMLInputElement>(null)
  const fileVideoRef = useRef<HTMLInputElement>(null)

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ff_user')
      if (raw) setUser(JSON.parse(raw))
    } catch {
      setUser(null)
    }
    try {
      const raw = localStorage.getItem(AUCTIONS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLots(parsed as AuctionLot[])
          return
        }
      }
    } catch {
      // ignore
    }
    // seed
    setLots(SEED)
    try {
      localStorage.setItem(AUCTIONS_KEY, JSON.stringify(SEED))
    } catch {
      // ignore
    }
  }, [])

  // persist lots
  useEffect(() => {
    if (lots.length === 0) return
    try {
      localStorage.setItem(AUCTIONS_KEY, JSON.stringify(lots))
    } catch {
      // ignore
    }
  }, [lots])

  // countdown tick
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  // auto-mark sold when timer hits 0
  useEffect(() => {
    setLots((prev) =>
      prev.map((lot) => {
        if (lot.status === 'Live' && new Date(lot.endTime).getTime() <= now) {
          const winnerBid = lot.bids.length
            ? lot.bids.reduce((a, b) => (b.amount > a.amount ? b : a), lot.bids[0])
            : null
          return {
            ...lot,
            status: 'Sold — Escrow Pending',
            winner: winnerBid ? winnerBid.buyerName : lot.winner,
            currentBid: winnerBid ? winnerBid.amount : lot.currentBid,
          }
        }
        return lot
      }),
    )
  }, [now])

  const handleFile = (file: File | null, setter: (v: string) => void) => {
    if (!file) return
    try {
      const reader = new FileReader()
      reader.onload = () => setter(String(reader.result || ''))
      reader.readAsDataURL(file)
    } catch {
      // ignore
    }
  }

  const remaining = (endTime: string) => {
    const diff = new Date(endTime).getTime() - now
    if (diff <= 0) return '00:00'
    const m = Math.floor(diff / 60000)
    const s = Math.floor((diff % 60000) / 1000)
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const createAuction = () => {
    setCError('')
    if (!cCrop.trim()) { setCError(t('పంట పేరు వేయండి.', 'Enter crop name.')); return }
    if (!cQty || isNaN(parseFloat(cQty))) { setCError(t('పరిమాణం వేయండి.', 'Enter quantity.')); return }
    if (!cStart || isNaN(parseFloat(cStart))) { setCError(t('ప్రారంభ ధర వేయండి.', 'Enter starting price.')); return }
    if (!cTop || !cBottom || !cCloseup) { setCError(t('3 ఫోటోలు తప్పనిసరి.', 'All 3 proof photos are required.')); return }

    const nowDate = new Date()
    const stamp = `Captured Time: ${nowDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} • ${nowDate.toLocaleDateString('en-IN')} • ${user?.village || 'Village'}`
    const lot: AuctionLot = {
      id: `auction-${Date.now()}`,
      crop: cCrop.trim(),
      variety: cVariety.trim() || 'Standard',
      quantityKg: parseFloat(cQty),
      startingPrice: parseFloat(cStart),
      currentBid: parseFloat(cStart),
      bidderCount: 0,
      endTime: new Date(Date.now() + 1000 * 60 * 60).toISOString(),
      status: 'Live',
      farmerName: user?.name || 'Farmer',
      farmerTrust: '4.5★ • 1 Verified Sale',
      village: user?.village || 'Village',
      proofTop: cTop,
      proofBottom: cBottom,
      proofCloseup: cCloseup,
      proofVideo: cVideo || undefined,
      capturedAt: stamp,
      bids: [],
    }
    setLots((prev) => [lot, ...prev])
    // reset
    setCCrop(''); setCVariety(''); setCQty(''); setCStart('')
    setCTop(''); setCBottom(''); setCCloseup(''); setCVideo('')
    setCreateOpen(false)
  }

  const placeBid = () => {
    if (!bidLot) return
    setBidError('')
    const amt = parseFloat(bidAmount)
    if (isNaN(amt) || amt <= bidLot.currentBid) {
      setBidError(t('బిడ్ ప్రస్తుత ధర కంటే ఎక్కువ ఉండాలి.', 'Bid must be higher than current price.'))
      return
    }
    const buyerName = user?.name || 'Buyer'
    setLots((prev) =>
      prev.map((l) => {
        if (l.id !== bidLot.id) return l
        const newBid: Bid = { amount: amt, buyerName, time: new Date().toISOString() }
        return {
          ...l,
          currentBid: amt,
          bidderCount: l.bidderCount + 1,
          bids: [...l.bids, newBid],
        }
      }),
    )
    setBidLot(null)
    setBidAmount('')
  }

  const flagListing = (lotId: string) => {
    try {
      const raw = localStorage.getItem(FLAGGED_KEY)
      const list: Flagged[] = raw ? JSON.parse(raw) : []
      list.push({ lotId, reason: 'Suspicious listing reported by buyer', createdAt: new Date().toISOString() })
      localStorage.setItem(FLAGGED_KEY, JSON.stringify(list))
    } catch {
      // ignore
    }
    alert(t('రిపోర్ట్ చేయబడింది. అడ్మిన్ సమీక్షిస్తారు.', 'Reported. Admin will review.'))
  }

  const isImage = (v: string) => v.startsWith('data:') || v.startsWith('http')

  const renderProof = (val: string) => {
    if (isImage(val)) return <img src={val} alt="proof" className="w-full h-48 object-cover rounded-xl" />
    return <div className="w-full h-48 flex items-center justify-center text-6xl bg-gray-50 rounded-xl">{val}</div>
  }

  const filteredLots = lots.filter((l) => {
    if (tab === 'all') return true
    if (tab === 'mine') return l.farmerName === (user?.name || '')
    if (tab === 'bids') return l.bids.some((b) => b.buyerName === (user?.name || ''))
    return true
  })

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
            <p className="text-sm font-extrabold text-gray-900">Live Harvest Auction</p>
            <p className="text-[10px] text-gray-500">లైవ్ వేలం</p>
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
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {(['all', 'mine', 'bids'] as const).map((tb) => (
              <button
                key={tb}
                type="button"
                onClick={() => setTab(tb)}
                className={`px-3 py-2 rounded-full text-xs font-bold border ${
                  tab === tb ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'
                }`}
              >
                {tb === 'all' ? t('అన్నీ', 'All Live') : tb === 'mine' ? t('నా లిస్టింగ్స్', 'My Listings') : t('నా బిడ్స్', 'My Bids')}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-10 px-4 rounded-full bg-[#16A34A] text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="h-4 w-4" /> {t('వేలం పెట్టండి', 'Create Live Auction')}
          </button>
        </div>

        {filteredLots.length === 0 && (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
            {t('లైవ్ వేలాలు లేవు.', 'No live auctions.')}
          </div>
        )}

        {filteredLots.map((lot) => (
          <div key={lot.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
            {/* proof switcher */}
            <div className="flex gap-2 mb-2">
              {(['top', 'bottom', 'closeup', 'video'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => { setProofLot(lot); setProofView(v) }}
                  className="text-[10px] font-bold px-2 py-1 rounded-full border border-gray-200 bg-gray-50"
                >
                  {v === 'top' ? t('పైభాగం', 'Top') : v === 'bottom' ? t('కింద', 'Bottom') : v === 'closeup' ? t('క్లోజ్-అప్', 'Close-up') : t('వీడియో', 'Video')}
                </button>
              ))}
            </div>
            <div className="rounded-xl overflow-hidden border border-gray-100">
              {proofLot?.id === lot.id && proofView === 'bottom'
                ? renderProof(lot.proofBottom)
                : proofLot?.id === lot.id && proofView === 'closeup'
                ? renderProof(lot.proofCloseup)
                : proofLot?.id === lot.id && proofView === 'video'
                ? lot.proofVideo
                  ? isImage(lot.proofVideo)
                    ? renderProof(lot.proofVideo)
                    : <video src={lot.proofVideo} controls className="w-full h-48 object-cover" />
                  : <div className="w-full h-48 flex items-center justify-center text-gray-400 text-sm bg-gray-50">{t('వీడియో లేదు', 'No video')}</div>
                : renderProof(lot.proofTop)}
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-extrabold text-gray-900">{lot.crop}</p>
                <p className="text-xs text-gray-500">{lot.variety} • {lot.quantityKg} kg • {lot.village}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-gray-500">{t('ప్రారంభం', 'Start')}: ₹{lot.startingPrice}/kg</p>
                <p className="text-sm font-extrabold text-[#2563EB]">{t('ప్రస్తుత బిడ్', 'Current Bid')}: ₹{lot.currentBid}/kg</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>{t('బిడ్డర్లు', 'Bidders')}: {lot.bidderCount}</span>
              <span className="inline-flex items-center gap-1 font-bold text-red-600">
                <Clock className="h-3 w-3" /> {remaining(lot.endTime)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[10px] text-gray-500">{lot.farmerName} • {lot.farmerTrust}</span>
              <button
                type="button"
                onClick={() => setEscrowOpen(true)}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7C3AED] bg-purple-50 px-2 py-1 rounded-full"
              >
                <Shield className="h-3 w-3" /> 🛡️ Escrow Protected
              </button>
            </div>

            <p className="text-[10px] text-gray-400">{lot.capturedAt}</p>

            {lot.status === 'Live' ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setBidLot(lot); setBidAmount(''); setBidError('') }}
                  className="flex-1 h-11 rounded-full bg-[#2563EB] text-white text-sm font-bold"
                >
                  {t('బిడ్ వేయండి', 'Place Bid')}
                </button>
                <button
                  type="button"
                  onClick={() => flagListing(lot.id)}
                  className="h-11 px-3 rounded-full border border-gray-200 text-gray-600 text-xs font-bold inline-flex items-center gap-1"
                >
                  <Flag className="h-3 w-3" /> {t('ఫ్లాగ్', 'Flag')}
                </button>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-2">
                <p className="text-sm font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4" /> {t('అమ్మబడింది — ఎస్క్రో పెండింగ్', 'Sold — Escrow Pending')}
                </p>
                <p className="text-xs text-emerald-800">
                  {t('గెలిచిన బిడ్', 'Winning bid')}: ₹{lot.currentBid}/kg • {lot.winner || '-'}
                </p>
                <button
                  type="button"
                  onClick={() => router.push('/orders')}
                  className="w-full h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold"
                >
                  {t('డిస్పాచ్ నిర్ధారించు / ఎస్క్రో ఆర్డర్', 'Confirm Dispatch / View Escrow Order')}
                </button>
              </div>
            )}
          </div>
        ))}
      </main>

      {/* Create modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('కొత్త వేలం', 'Create Live Auction')}</p>
              <button type="button" onClick={() => setCreateOpen(false)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-gray-500">{t('3 ఫోటోలు తప్పనిసరి: పైభాగం, కింద/మధ్య, క్లోజ్-అప్.', '3 photos required: top, bottom/middle, close-up.')}</p>

            <input value={cCrop} onChange={(e) => setCCrop(e.target.value)} placeholder={t('పంట', 'Crop')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={cVariety} onChange={(e) => setCVariety(e.target.value)} placeholder={t('రకం', 'Variety')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input type="number" value={cQty} onChange={(e) => setCQty(e.target.value)} placeholder={t('పరిమాణం (kg)', 'Quantity (kg)')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input type="number" value={cStart} onChange={(e) => setCStart(e.target.value)} placeholder={t('ప్రారంభ ధర (₹/kg)', 'Starting Price (₹/kg)')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />

            <ProofUpload label={t('పైభాగం ఫోటో/వీడియో', 'Top Layer View')} value={cTop} onPick={() => fileTopRef.current?.click()} onClear={() => setCTop('')} />
            <input ref={fileTopRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFile(e.target.files?.[0] || null, setCTop)} />

            <ProofUpload label={t('కింద/మధ్య శాంపిల్ (దిగువన దెబ్బతిన్న ఉత్పత్తిని దాచవద్దు)', 'Bottom/Middle Crate Sample')} value={cBottom} onPick={() => fileBottomRef.current?.click()} onClear={() => setCBottom('')} />
            <input ref={fileBottomRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFile(e.target.files?.[0] || null, setCBottom)} />

            <ProofUpload label={t('చేతితో తీసిన క్లోజ్-అప్ శాంపిల్', 'Random Handful Close-up')} value={cCloseup} onPick={() => fileCloseupRef.current?.click()} onClear={() => setCCloseup('')} />
            <input ref={fileCloseupRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFile(e.target.files?.[0] || null, setCCloseup)} />

            <div className="rounded-xl border border-gray-200 p-3">
              <p className="text-xs font-bold text-gray-700 mb-2">{t('లైవ్ వీడియో (ఐచ్ఛికం)', 'Live Video (optional)')}</p>
              <button type="button" onClick={() => fileVideoRef.current?.click()} className="h-9 px-3 rounded-lg border border-gray-200 text-xs font-bold inline-flex items-center gap-1">
                <Video className="h-3 w-3" /> {t('వీడియో ఎంచుకోండి', 'Choose Video')}
              </button>
              <input ref={fileVideoRef} type="file" accept="video/*" capture="environment" className="hidden" onChange={(e) => handleFile(e.target.files?.[0] || null, setCVideo)} />
              {cVideo && <p className="text-[10px] text-emerald-600 mt-1">{t('వీడియో జోడించబడింది', 'Video attached')}</p>}
            </div>

            {cError && <p className="text-sm text-red-600">{cError}</p>}

            <button type="button" onClick={createAuction} className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold">
              {t('వేలం ప్రచురించు', 'Publish Auction')}
            </button>
          </div>
        </div>
      )}

      {/* Bid modal */}
      {bidLot && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('బిడ్ వేయండి', 'Place Bid')}</p>
              <button type="button" onClick={() => setBidLot(null)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-gray-500">{bidLot.crop} • {t('ప్రస్తుతం', 'Current')}: ₹{bidLot.currentBid}/kg</p>
            <input
              type="number"
              value={bidAmount}
              onChange={(e) => setBidAmount(e.target.value)}
              placeholder={t('మీ బిడ్ (₹/kg)', 'Your bid (₹/kg)')}
              className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900"
            />
            {bidError && <p className="text-sm text-red-600">{bidError}</p>}
            <button type="button" onClick={placeBid} className="w-full h-11 rounded-full bg-[#2563EB] text-white font-bold">
              {t('నిర్ధారించు', 'Confirm Bid')}
            </button>
          </div>
        </div>
      )}

      {/* Escrow modal */}
      {escrowOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">🛡️ Escrow Protected</p>
              <button type="button" onClick={() => setEscrowOpen(false)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="text-sm text-gray-700 space-y-2 list-disc pl-5">
              <li>{t('గెలిచిన బిడ్ మొత్తం ఎస్క్రోలో సురక్షితంగా ఉంచబడుతుంది, వెంటనే విడుదల కాదు.', 'Winning bid amount is held safely in Escrow, not released immediately.')}</li>
              <li>{t('డెలివరీ తర్వాత క్రేట్/బ్యాగ్ పూర్తిగా తనిఖీ చేయండి.', 'Inspect the full crate/bag upon arrival.')}</li>
              <li>{t('నాణ్యత సరిపోకపోతే చెల్లింపు విడుదల చేయడానికి ముందు "Report Quality Mismatch / Dispute" క్లిక్ చేయండి.', 'If quality does not match the 3-angle proof, click "Report Quality Mismatch / Dispute" before releasing payment.')}</li>
            </ul>
            <button
              type="button"
              onClick={() => { setEscrowOpen(false); router.push('/orders') }}
              className="w-full h-10 rounded-full bg-[#7C3AED] text-white text-xs font-bold"
            >
              {t('డిస్ప్యూట్ / ఆర్డర్లు', 'Report Mismatch / Orders')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function ProofUpload({ label, value, onPick, onClear }: { label: string; value: string; onPick: () => void; onClear: () => void }) {
  const isImg = value.startsWith('data:') || value.startsWith('http')
  return (
    <div className="rounded-xl border border-gray-200 p-3">
      <p className="text-xs font-bold text-gray-700 mb-2">{label}</p>
      {value ? (
        <div className="flex items-center gap-2">
          {isImg ? <img src={value} alt="proof" className="h-12 w-12 object-cover rounded-lg" /> : <span className="text-2xl">{value}</span>}
          <button type="button" onClick={onClear} className="text-xs text-red-600 font-bold">{/* clear */}✕</button>
        </div>
      ) : (
        <button type="button" onClick={onPick} className="h-9 px-3 rounded-lg border border-gray-200 text-xs font-bold inline-flex items-center gap-1">
          <ImageIcon className="h-3 w-3" /> {label.includes('Video') ? 'Upload' : 'Choose Photo'}
        </button>
      )}
    </div>
  )
}