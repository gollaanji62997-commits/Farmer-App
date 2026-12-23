'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Plus,
  Phone,
  Volume2,
  Search,
  X,
} from 'lucide-react'

type Lang = 'te' | 'en'

type Booking = {
  id: string
  farmerName: string
  farmerPhone: string
  crop: string
  weightKg: number
  bookedAt: string
}

type TruckPool = {
  id: string
  vehicleType: string
  vehicleNumber: string
  driverName: string
  driverPhone: string
  fromVillage: string
  toMarket: string
  departureDate: string
  departureTime: string
  maxCapacityKg: number
  totalTripCost: number
  status: 'OPEN' | 'FULL' | 'DISPATCHED'
  bookings: Booking[]
}

const STORAGE_KEY = 'ff_truck_pools'

const SEED: TruckPool[] = [
  {
    id: 'seed-truck-1',
    vehicleType: 'Tata Ace 1.5T',
    vehicleNumber: 'AP 03 AB 1234',
    driverName: 'Suresh',
    driverPhone: '9876543210',
    fromVillage: 'Madanapalle',
    toMarket: 'Bangalore KR Market',
    departureDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    departureTime: '06:00',
    maxCapacityKg: 1500,
    totalTripCost: 4500,
    status: 'OPEN',
    bookings: [],
  },
  {
    id: 'seed-truck-2',
    vehicleType: 'Bolero Pickup 2T',
    vehicleNumber: 'AP 02 CD 5678',
    driverName: 'Ravi',
    driverPhone: '9123456789',
    fromVillage: 'Anantapur',
    toMarket: 'Tirupati',
    departureDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    departureTime: '05:30',
    maxCapacityKg: 2000,
    totalTripCost: 5000,
    status: 'OPEN',
    bookings: [],
  },
  {
    id: 'seed-truck-3',
    vehicleType: 'Eicher 4T',
    vehicleNumber: 'AP 21 EF 9012',
    driverName: 'Mahesh',
    driverPhone: '9988776655',
    fromVillage: 'Kurnool',
    toMarket: 'Hyderabad',
    departureDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    departureTime: '04:00',
    maxCapacityKg: 4000,
    totalTripCost: 9000,
    status: 'OPEN',
    bookings: [],
  },
]

export default function TrucksPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [pools, setPools] = useState<TruckPool[]>([])
  const [user, setUser] = useState<{ name?: string; phone?: string } | null>(null)
  const [query, setQuery] = useState('')
  const [openOnly, setOpenOnly] = useState(false)

  const [createOpen, setCreateOpen] = useState(false)
  const [joinPool, setJoinPool] = useState<TruckPool | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  // create form
  const [cVehicleType, setCVehicleType] = useState('Tata Ace 1.5T')
  const [cVehicleNumber, setCVehicleNumber] = useState('')
  const [cDriverName, setCDriverName] = useState('')
  const [cDriverPhone, setCDriverPhone] = useState('')
  const [cFrom, setCFrom] = useState('')
  const [cTo, setCto] = useState('')
  const [cDate, setCDate] = useState('')
  const [cTime, setCTime] = useState('')
  const [cCapacity, setCCapacity] = useState('')
  const [cCost, setCCost] = useState('')
  const [cError, setCError] = useState('')

  // join form
  const [jName, setJName] = useState('')
  const [jPhone, setJPhone] = useState('')
  const [jCrop, setJCrop] = useState('')
  const [jWeight, setJWeight] = useState('')
  const [jError, setJError] = useState('')

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ff_user')
      if (raw) setUser(JSON.parse(raw))
    } catch {
      setUser(null)
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPools(parsed as TruckPool[])
          return
        }
      }
    } catch {
      // ignore
    }
    setPools(SEED)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED))
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    if (pools.length === 0) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pools))
    } catch {
      // ignore
    }
  }, [pools])

  const usedWeight = (p: TruckPool) => p.bookings.reduce((s, b) => s + b.weightKg, 0)
  const remainingWeight = (p: TruckPool) => p.maxCapacityKg - usedWeight(p)

  const costShare = (booking: Booking, pool: TruckPool) => {
    const used = usedWeight(pool)
    if (used <= 0) return 0
    return Math.round((booking.weightKg / used) * pool.totalTripCost)
  }

  // live preview for join modal
  const previewWeight = parseFloat(jWeight) || 0
  const joinPoolRemaining = joinPool ? remainingWeight(joinPool) : 0
  const newTotal = joinPool ? usedWeight(joinPool) + previewWeight : 0
  const previewShare = joinPool && newTotal > 0
    ? Math.round((previewWeight / newTotal) * joinPool.totalTripCost)
    : 0

  const filtered = pools.filter((p) => {
    const q = query.toLowerCase()
    const match = !q || p.fromVillage.toLowerCase().includes(q) || p.toMarket.toLowerCase().includes(q)
    const open = !openOnly || p.status === 'OPEN'
    return match && open
  })

  const createPool = () => {
    setCError('')
    if (!cVehicleNumber.trim() || !cDriverName.trim() || !cDriverPhone.trim() || !cFrom.trim() || !cTo.trim() || !cDate || !cTime) {
      setCError(t('అన్ని ఫీల్డ్స్ వేయండి.', 'Fill all required fields.'))
      return
    }
    const cap = parseFloat(cCapacity)
    const cost = parseFloat(cCost)
    if (isNaN(cap) || cap <= 0 || isNaN(cost) || cost <= 0) {
      setCError(t('సానుకూల సంఖ్యలు వేయండి.', 'Enter positive numbers.'))
      return
    }
    const pool: TruckPool = {
      id: `truck-${Date.now()}`,
      vehicleType: cVehicleType,
      vehicleNumber: cVehicleNumber.trim(),
      driverName: cDriverName.trim(),
      driverPhone: cDriverPhone.trim(),
      fromVillage: cFrom.trim(),
      toMarket: cTo.trim(),
      departureDate: cDate,
      departureTime: cTime,
      maxCapacityKg: cap,
      totalTripCost: cost,
      status: 'OPEN',
      bookings: [],
    }
    setPools((prev) => [pool, ...prev])
    setCreateOpen(false)
    setCVehicleNumber(''); setCDriverName(''); setCDriverPhone('')
    setCFrom(''); setCto(''); setCDate(''); setCTime('')
    setCCapacity(''); setCCost('')
  }

  const joinTruck = () => {
    if (!joinPool) return
    setJError('')
    if (!jName.trim() || !jPhone.trim() || !jCrop.trim()) {
      setJError(t('అన్ని ఫీల్డ్స్ వేయండి.', 'Fill all fields.'))
      return
    }
    const w = parseFloat(jWeight)
    if (isNaN(w) || w <= 0) {
      setJError(t('సరైన బరువు వేయండి.', 'Enter valid weight.'))
      return
    }
    const rem = remainingWeight(joinPool)
    if (w > rem) {
      setJError(t(`ఈ ట్రక్‌లో కేవలం ${rem} kg స్థలం మిగిలి ఉంది.`, `Only ${rem} kg space left on this truck.`))
      return
    }
    const booking: Booking = {
      id: `b-${Date.now()}`,
      farmerName: jName.trim(),
      farmerPhone: jPhone.trim(),
      crop: jCrop.trim(),
      weightKg: w,
      bookedAt: new Date().toISOString(),
    }
    setPools((prev) =>
      prev.map((p) => {
        if (p.id !== joinPool.id) return p
        const newBookings = [...p.bookings, booking]
        const newUsed = newBookings.reduce((s, b) => s + b.weightKg, 0)
        const newStatus = newUsed >= p.maxCapacityKg ? 'FULL' : 'OPEN'
        return { ...p, bookings: newBookings, status: newStatus }
      }),
    )
    setJoinPool(null)
    setJName(''); setJPhone(''); setJCrop(''); setJWeight('')
    alert(t('బుకింగ్ విజయవంతం!', 'Booking confirmed!'))
  }

  const leavePool = (poolId: string, bookingId: string) => {
    setPools((prev) =>
      prev.map((p) => {
        if (p.id !== poolId) return p
        const newBookings = p.bookings.filter((b) => b.id !== bookingId)
        const newUsed = newBookings.reduce((s, b) => s + b.weightKg, 0)
        const newStatus = newUsed >= p.maxCapacityKg ? 'FULL' : 'OPEN'
        return { ...p, bookings: newBookings, status: newStatus }
      }),
    )
  }

  const speak = (p: TruckPool) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const rem = remainingWeight(p)
      const perQ = p.totalTripCost / (p.maxCapacityKg / 100)
      const text =
        lang === 'te'
          ? `${p.fromVillage} నుండి ${p.toMarket}. మిగిలిన స్థలం ${rem} కిలోలు. క్వింటాల్‌కు సుమారు ${Math.round(perQ)} రూపాయలు.`
          : `${p.fromVillage} to ${p.toMarket}. Remaining space ${rem} kg. About ${Math.round(perQ)} rupees per quintal.`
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
            <p className="text-sm font-extrabold text-gray-900">Shared Truck Pool</p>
            <p className="text-[10px] text-gray-500">ట్రక్ పూలింగ్</p>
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
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('ఫ్రమ్/టు వెతకండి', 'Search from/to')}
              className="w-full h-11 rounded-xl border border-gray-200 pl-10 pr-3 text-gray-900"
            />
          </div>
          <button
            type="button"
            onClick={() => setOpenOnly((o) => !o)}
            className={`h-11 px-3 rounded-xl text-xs font-bold border ${openOnly ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'}`}
          >
            {t('Open Only', 'Open Only')}
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-11 px-3 rounded-xl bg-[#16A34A] text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="h-4 w-4" /> {t('కొత్త ట్రక్', 'New Pool')}
          </button>
        </div>

        {filtered.length === 0 && (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
            {t('ట్రక్ పూల్స్ లేవు.', 'No truck pools.')}
          </div>
        )}

        {filtered.map((p) => {
          const used = usedWeight(p)
          const rem = remainingWeight(p)
          const pct = p.maxCapacityKg > 0 ? Math.round((used / p.maxCapacityKg) * 100) : 0
          return (
            <div key={p.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-extrabold text-gray-900">{p.fromVillage} → {p.toMarket}</p>
                  <p className="text-xs text-gray-500">{p.vehicleType} • {p.vehicleNumber}</p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${p.status === 'OPEN' ? 'bg-emerald-50 text-emerald-700' : p.status === 'FULL' ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>
                  {p.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                <div>{t('డ్రైవర్', 'Driver')}: {p.driverName}</div>
                <div>{t('తేదీ', 'Date')}: {p.departureDate} {p.departureTime}</div>
                <div>{t('మొత్తం ఖర్చు', 'Total Cost')}: ₹{p.totalTripCost}</div>
                <div>{t('మిగిలిన స్థలం', 'Remaining')}: {rem} kg</div>
              </div>

              <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full bg-[#16A34A]" style={{ width: `${pct}%` }} />
              </div>
              <p className="text-[10px] text-gray-500">{used}/{p.maxCapacityKg} kg ({pct}%)</p>

              <div className="flex gap-2">
                <a
                  href={`tel:${p.driverPhone}`}
                  className="flex-1 h-10 rounded-full bg-[#2563EB] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                >
                  <Phone className="h-3 w-3" /> {t('డ్రైవర్‌ను కాల్ చేయండి', 'Call Driver')}
                </a>
                {p.status === 'OPEN' && (
                  <button
                    type="button"
                    onClick={() => { setJoinPool(p); setJName(user?.name || ''); setJPhone(user?.phone || ''); setJCrop(''); setJWeight(''); setJError('') }}
                    className="flex-1 h-10 rounded-full bg-[#16A34A] text-white text-xs font-bold"
                  >
                    {t('సీటు బుక్ చేయండి', 'Join This Truck')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => speak(p)}
                  className="h-10 px-3 rounded-full border border-gray-200 text-gray-600 text-xs font-bold inline-flex items-center gap-1"
                >
                  <Volume2 className="h-3 w-3" /> 🔊
                </button>
              </div>

              {/* Breakdown */}
              <button
                type="button"
                onClick={() => setExpanded(expanded === p.id ? null : p.id)}
                className="text-xs font-bold text-[#2563EB]"
              >
                {expanded === p.id ? t('దాచు', 'Hide') : t('ఫార్మర్ వివరాలు', 'Farmer Breakdown')}
              </button>
              {expanded === p.id && (
                <div className="space-y-2">
                  {p.bookings.length === 0 && (
                    <p className="text-xs text-gray-400">{t('ఇంకా బుకింగ్స్ లేవు.', 'No bookings yet.')}</p>
                  )}
                  {p.bookings.map((b) => {
                    const share = costShare(b, p)
                    const used = usedWeight(p)
                    const pct = used > 0 ? Math.round((b.weightKg / used) * 100) : 0
                    return (
                      <div key={b.id} className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2 text-xs">
                        <div>
                          <p className="font-bold text-gray-900">{b.farmerName}</p>
                          <p className="text-gray-500">{b.crop} • {b.weightKg} kg ({pct}%)</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-[#16A34A]">₹{share}</span>
                          <button
                            type="button"
                            onClick={() => leavePool(p.id, b.id)}
                            className="text-[10px] text-red-600 font-bold"
                          >
                            {t('రద్దు', 'Leave')}
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </main>

      {/* Create modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('కొత్త ట్రక్ పూల్', 'Create New Truck Pool')}</p>
              <button type="button" onClick={() => setCreateOpen(false)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <select value={cVehicleType} onChange={(e) => setCVehicleType(e.target.value)} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900">
              <option>Tata Ace 1.5T</option>
              <option>Bolero Pickup 2T</option>
              <option>Eicher 4T</option>
            </select>
            <input value={cVehicleNumber} onChange={(e) => setCVehicleNumber(e.target.value)} placeholder={t('వాహన నంబర్', 'Vehicle No.')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={cDriverName} onChange={(e) => setCDriverName(e.target.value)} placeholder={t('డ్రైవర్ పేరు', 'Driver Name')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={cDriverPhone} onChange={(e) => setCDriverPhone(e.target.value)} placeholder={t('డ్రైవర్ ఫోన్', 'Driver Phone')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={cFrom} onChange={(e) => setCFrom(e.target.value)} placeholder={t('ఎక్కడ నుండి', 'From Village')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={cTo} onChange={(e) => setCto(e.target.value)} placeholder={t('ఎక్కడికి', 'To Market')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={cDate} onChange={(e) => setCDate(e.target.value)} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
              <input type="time" value={cTime} onChange={(e) => setCTime(e.target.value)} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            </div>
            <input type="number" value={cCapacity} onChange={(e) => setCCapacity(e.target.value)} placeholder={t('గరిష్ట సామర్థ్యం (kg)', 'Max Capacity (kg)')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input type="number" value={cCost} onChange={(e) => setCCost(e.target.value)} placeholder={t('మొత్తం అద్దె (₹)', 'Total Rent (₹)')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            {cError && <p className="text-sm text-red-600">{cError}</p>}
            <button type="button" onClick={createPool} className="w-full h-12 rounded-full bg-[#16A34A] text-white font-bold">
              {t('సృష్టించు', 'Create Pool')}
            </button>
          </div>
        </div>
      )}

      {/* Join modal */}
      {joinPool && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{t('సీటు బుక్ చేయండి', 'Join This Truck')}</p>
              <button type="button" onClick={() => setJoinPool(null)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-gray-500">{joinPool.fromVillage} → {joinPool.toMarket} • {t('మిగిలిన', 'Remaining')}: {joinPoolRemaining} kg</p>
            <input value={jName} onChange={(e) => setJName(e.target.value)} placeholder={t('రైతు పేరు', 'Farmer Name')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={jPhone} onChange={(e) => setJPhone(e.target.value)} placeholder={t('ఫోన్', 'Phone')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input value={jCrop} onChange={(e) => setJCrop(e.target.value)} placeholder={t('పంట', 'Crop')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            <input type="number" value={jWeight} onChange={(e) => setJWeight(e.target.value)} placeholder={t('బరువు (kg)', 'Weight (kg)')} className="w-full h-11 rounded-xl border border-gray-200 px-3 text-gray-900" />
            {previewWeight > 0 && joinPool && (
              <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                {t('మీ అంచనా వాటా', 'Your estimated share')} = ({jWeight} / {newTotal}) × ₹{joinPool.totalTripCost} = ₹{previewShare} ({t('మరింత మంది చేరితే తగ్గుతుంది!', 'decreases as more farmers join!')})
              </div>
            )}
            {jError && <p className="text-sm text-red-600">{jError}</p>}
            <button type="button" onClick={joinTruck} className="w-full h-11 rounded-full bg-[#16A34A] text-white font-bold">
              {t('నిర్ధారించు', 'Confirm Booking')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}