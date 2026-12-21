'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Truck } from 'lucide-react'

type Pool = {
  id: string
  route: string
  vehicle: string
  capacityKg: number
  totalFare: number
  availableKg: number
  bookings: { weight: number; cost: number }[]
  createdAt: string
}

const POOLS_KEY = 'freshfarm-truck-pools'

export default function TrucksPage() {
  const [pools, setPools] = useState<Pool[]>([])
  const [route, setRoute] = useState('')
  const [vehicle, setVehicle] = useState('')
  const [capacityKg, setCapacityKg] = useState('')
  const [totalFare, setTotalFare] = useState('')
  const [availableKg, setAvailableKg] = useState('')
  const [joinPoolId, setJoinPoolId] = useState<string | null>(null)
  const [farmerWeight, setFarmerWeight] = useState('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(POOLS_KEY)
      if (raw) setPools(JSON.parse(raw))
    } catch {
      // Ignore.
    }
  }, [])

  const persist = (next: Pool[]) => {
    setPools(next)
    try {
      localStorage.setItem(POOLS_KEY, JSON.stringify(next))
    } catch {
      // Ignore.
    }
  }

  const addPool = () => {
    if (!route.trim() || !vehicle.trim()) return
    const cap = Number(capacityKg) || 0
    const fare = Number(totalFare) || 0
    const avail = Number(availableKg) || cap
    const pool: Pool = {
      id: `pool-${Date.now()}`,
      route: route.trim(),
      vehicle: vehicle.trim(),
      capacityKg: cap,
      totalFare: fare,
      availableKg: avail,
      bookings: [],
      createdAt: new Date().toISOString(),
    }
    persist([pool, ...pools])
    setRoute('')
    setVehicle('')
    setCapacityKg('')
    setTotalFare('')
    setAvailableKg('')
  }

  const joinPool = (pool: Pool) => {
    const w = Number(farmerWeight) || 0
    if (w <= 0 || w > pool.availableKg) return
    const totalWeight = pool.bookings.reduce((s, b) => s + b.weight, 0) + w
    // Recalculate costs proportionally for all bookings including new one.
    const allWeights = [...pool.bookings.map((b) => b.weight), w]
    const total = allWeights.reduce((s, n) => s + n, 0) || 1
    const newBookings = [
      ...pool.bookings.map((b, i) => ({
        weight: b.weight,
        cost: (allWeights[i] / total) * pool.totalFare,
      })),
      { weight: w, cost: (w / total) * pool.totalFare },
    ]
    const updated: Pool = {
      ...pool,
      availableKg: Math.max(0, pool.availableKg - w),
      bookings: newBookings,
    }
    persist(pools.map((p) => (p.id === pool.id ? updated : p)))
    setJoinPoolId(null)
    setFarmerWeight('')
  }

  const calcCost = (pool: Pool, weight: number) => {
    const booked = pool.bookings.reduce((s, b) => s + b.weight, 0)
    const total = booked + weight
    if (total <= 0) return 0
    return (weight / total) * pool.totalFare
  }

  return (
    <div className="min-h-screen bg-[#030E09] pb-24 text-white">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-4">
        <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5">←</Link>
        <div>
          <h1 className="text-lg font-extrabold">Truck Pooling / ట్రక్ పూలింగ్</h1>
          <p className="text-[11px] text-white/60">Shared transport</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md space-y-4 px-4 pt-4">
        <div className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4 space-y-3">
          <h2 className="text-sm font-extrabold text-emerald-300">Post New Pool</h2>
          <input value={route} onChange={(e) => setRoute(e.target.value)} placeholder="Route (e.g. Madanapalle → Bangalore)" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
          <input value={vehicle} onChange={(e) => setVehicle(e.target.value)} placeholder="Vehicle (e.g. 8-ton truck)" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
          <input value={capacityKg} onChange={(e) => setCapacityKg(e.target.value)} placeholder="Capacity (kg)" type="number" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
          <input value={totalFare} onChange={(e) => setTotalFare(e.target.value)} placeholder="Total fare (₹)" type="number" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
          <input value={availableKg} onChange={(e) => setAvailableKg(e.target.value)} placeholder="Available kg" type="number" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
          <button type="button" onClick={addPool} className="w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white">Post Pool</button>
        </div>

        <div className="space-y-3">
          {pools.length === 0 && <p className="text-center text-xs text-white/60">No pools yet.</p>}
          {pools.map((pool) => (
            <div key={pool.id} className="rounded-2xl border border-emerald-500/20 bg-[#0A2E23] p-4">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-emerald-400" />
                <h2 className="text-sm font-extrabold">{pool.route}</h2>
              </div>
              <p className="mt-2 text-xs text-white/70">Vehicle: {pool.vehicle}</p>
              <p className="text-xs text-white/70">Capacity: {pool.capacityKg} kg • Available: {pool.availableKg} kg</p>
              <p className="text-xs text-white/70">Total fare: ₹{pool.totalFare.toLocaleString('en-IN')}</p>
              <p className="text-xs text-white/70">Bookings: {pool.bookings.length}</p>

              {joinPoolId === pool.id ? (
                <div className="mt-3 space-y-2">
                  <input value={farmerWeight} onChange={(e) => setFarmerWeight(e.target.value)} placeholder="Your weight (kg)" type="number" className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white" />
                  <p className="text-[10px] text-white/60">
                    Estimated cost: ₹{calcCost(pool, Number(farmerWeight) || 0).toFixed(2)} (proportional)
                  </p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => joinPool(pool)} className="flex-1 rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white">Confirm Join</button>
                    <button type="button" onClick={() => setJoinPoolId(null)} className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2 text-sm font-bold text-white">Cancel</button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setJoinPoolId(pool.id)} className="mt-3 w-full rounded-xl bg-emerald-600 py-2 text-sm font-bold text-white">Join Pool</button>
              )}

              {pool.bookings.length > 0 && (
                <div className="mt-3 space-y-1">
                  {pool.bookings.map((b, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
                      <span>{b.weight} kg</span>
                      <span className="text-emerald-300">₹{b.cost.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}