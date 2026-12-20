'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Mic, Camera, ChevronRight, ChevronLeft, Plus, Minus, CheckCircle2, ShoppingBag } from 'lucide-react'

const CROPS = [
  { name: 'Tomato', emoji: '🍅' },
  { name: 'Chilli', emoji: '🌶️' },
  { name: 'Onion', emoji: '🧅' },
  { name: 'Jowar', emoji: '🌾' },
  { name: 'Cotton', emoji: '☁️' },
  { name: 'Rice', emoji: '🍚' },
  { name: 'Potato', emoji: '🥔' },
  { name: 'Groundnut', emoji: '🥜' },
]

const PAYMENTS = [
  { key: 'cash_farm_gate', label: 'Cash at Farm Gate' },
  { key: 'upi', label: 'UPI' },
]

export default function SellWizardPage() {
  const [step, setStep] = useState(1)
  const [crop, setCrop] = useState('')
  const [qty, setQty] = useState(10)
  const [unit, setUnit] = useState('Quintals')
  const [price, setPrice] = useState('')
  const [marketPrice, setMarketPrice] = useState<number | null>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [payment, setPayment] = useState('cash_farm_gate')
  const [publishing, setPublishing] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!crop) return
    fetch(`/api/mandi?commodity=${encodeURIComponent(crop)}&state=Andhra%20Pradesh&limit=1`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then((data) => {
        const rec = Array.isArray(data?.records) ? data.records[0] : null
        if (rec && typeof rec.modal_price === 'number') setMarketPrice(rec.modal_price)
      })
      .catch(() => {})
  }, [crop])

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhoto(URL.createObjectURL(file))
  }

  const publish = () => {
    setPublishing(true)
    setTimeout(() => {
      setPublishing(false)
      setDone(true)
    }, 800)
  }

  if (done) {
    return (
      <div className="min-h-screen bg-[#F2F7F4] pb-24 text-gray-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-6 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-16 w-16 text-[#15803D]" />
          <h1 className="mt-3 text-2xl font-extrabold text-gray-900">Published!</h1>
          <p className="mt-1 text-sm text-gray-500">
            {crop} · {qty} {unit} · ₹{price}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white"
          >
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F2F7F4] pb-24 text-gray-900">
      <div className="mx-auto w-full max-w-md px-4 pt-4">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-100 bg-white text-gray-700 shadow-sm"
          >
            ←
          </Link>
          <h1 className="text-lg font-extrabold">Sell Your Crop</h1>
          <button
            type="button"
            aria-label="Voice input"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-100 bg-white text-[#15803D] shadow-sm"
          >
            <Mic className="h-5 w-5" />
          </button>
        </div>

        {/* Progress */}
        <div className="mt-4">
          <p className="text-xs font-bold text-gray-600">
            Step {step} of 4
          </p>
          <div className="mt-1 h-2 w-full rounded-full bg-gray-200">
            <div
              className="h-2 rounded-full bg-[#15803D] transition-all"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        <div className="mt-5 rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm">
          {/* Step 1 */}
          {step === 1 && (
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">ఏ పంట? (Select Crop)</h2>
              <p className="mt-1 text-sm text-gray-500">Just tap one!</p>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {CROPS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setCrop(c.name)}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-3 active:scale-95 ${
                      crop === c.name
                        ? 'border-[#15803D] bg-emerald-50'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-3xl">
                      {c.emoji}
                    </span>
                    <span className="text-xs font-bold text-gray-900">{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">ఎంత ఉంది? (Quantity)</h2>
              <div className="mt-4 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-2xl font-bold"
                >
                  <Minus className="h-6 w-6" />
                </button>
                <div className="text-center">
                  <p className="text-4xl font-extrabold text-[#15803D]">{qty}</p>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="mt-1 rounded-lg border border-gray-200 px-2 py-1 text-sm font-bold"
                  >
                    <option>Quintals</option>
                    <option>Bags</option>
                    <option>kg</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-2xl font-bold"
                >
                  <Plus className="h-6 w-6" />
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 justify-center">
                {[5, 10, 20, 50].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQty(n)}
                    className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700"
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">ఎంత ధర కావాలి? (Price)</h2>
              {marketPrice != null && (
                <p className="mt-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
                  Live APMC reference: ₹{marketPrice.toLocaleString('en-IN')}/quintal
                </p>
              )}
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Your price"
                className="mt-3 w-full rounded-xl border border-gray-200 px-3 py-3 text-lg font-bold"
              />
              {marketPrice != null && (
                <button
                  type="button"
                  onClick={() => setPrice(String(marketPrice))}
                  className="mt-3 w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-white"
                >
                  Use Market Price
                </button>
              )}
            </div>
          )}

          {/* Step 4 */}
          {step === 4 && (
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">ఫోటో & పబ్లిష్ (Photo & Confirm)</h2>
              <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-6">
                {photo ? (
                  <img src={photo} alt="harvest" className="h-32 w-32 rounded-xl object-cover" />
                ) : (
                  <>
                    <Camera className="h-10 w-10 text-gray-400" />
                    <span className="mt-2 text-sm font-bold text-gray-600">Take 1 photo</span>
                  </>
                )}
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhoto} />
              </label>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {PAYMENTS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setPayment(p.key)}
                    className={`rounded-xl border px-3 py-3 text-sm font-bold ${
                      payment === p.key
                        ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                        : 'border-gray-200 bg-white text-gray-600'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={publish}
                disabled={publishing}
                className="mt-5 w-full rounded-2xl bg-[#15803D] px-4 py-4 text-base font-extrabold text-white shadow-lg disabled:opacity-60"
              >
                {publishing ? 'Publishing...' : 'పంటను అమ్మకానికి పెట్టండి (Publish)'}
              </button>
            </div>
          )}
        </div>

        {/* Nav buttons */}
        <div className="mt-4 flex gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-gray-700"
            >
              <ChevronLeft className="mr-1 inline h-4 w-4" />
              Back
            </button>
          )}
          {step < 4 && (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              disabled={step === 1 && !crop}
              className="flex-1 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              Next
              <ChevronRight className="ml-1 inline h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
