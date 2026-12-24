'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Truck, MapPin, Plus, CheckCircle, Scale, LocateFixed, X, Users } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

type Participant = {
  id: string
  pool_id: string
  farmer_name: string
  crop: string | null
  weight_kg: number
  share_amount: number | null
  joined_at: string
}

type Pool = {
  id: string
  from_village: string
  to_market: string
  vehicle_type: string
  total_cost: number
  capacity_kg: number
  departure_at: string | null
  driver_phone: string | null
  created_at: string
  transport_pool_participants: Participant[] | null
}

function totalWeight(pool: Pool): number {
  const parts = pool.transport_pool_participants || []
  return parts.reduce((sum, p) => sum + Number(p.weight_kg || 0), 0)
}

function shareFor(participant: Participant, pool: Pool): number {
  const tw = totalWeight(pool)
  if (tw <= 0) return 0
  return Math.round((Number(participant.weight_kg) / tw) * Number(pool.total_cost))
}

const VEHICLE_TYPES = ['Auto', 'Tractor', 'Mini Truck']

export default function TransportPooling() {
  const [pools, setPools] = useState<Pool[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)

  // create form
  const [fromVillage, setFromVillage] = useState('')
  const [toMarket, setToMarket] = useState('')
  const [vehicleType, setVehicleType] = useState('Auto')
  const [totalCost, setTotalCost] = useState('')
  const [capacityKg, setCapacityKg] = useState('')
  const [departure, setDeparture] = useState('')
  const [driverPhone, setDriverPhone] = useState('')
  const [creating, setCreating] = useState(false)

  // join form
  const [joiningPoolId, setJoiningPoolId] = useState<string | null>(null)
  const [joinName, setJoinName] = useState('')
  const [joinCrop, setJoinCrop] = useState('')
  const [joinWeight, setJoinWeight] = useState('')
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState<string | null>(null)

  const fetchPools = async () => {
    if (!isSupabaseConfigured) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('transport_pools')
      .select('*, transport_pool_participants(*)')
      .order('created_at', { ascending: false })
    if (err) {
      setError(err.message)
      setPools([])
    } else {
      setPools((data as Pool[]) || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchPools()
  }, [])

  const handleCreate = async () => {
    setError(null)
    if (!fromVillage.trim() || !toMarket.trim()) {
      setError('Route (from/to) is required.')
      return
    }
    const cost = Number(totalCost)
    const cap = Number(capacityKg)
    if (!Number.isFinite(cost) || cost <= 0) {
      setError('Total cost must be greater than 0.')
      return
    }
    if (!Number.isFinite(cap) || cap <= 0) {
      setError('Capacity must be greater than 0.')
      return
    }
    setCreating(true)
    const { error: err } = await supabase.from('transport_pools').insert([
      {
        from_village: fromVillage.trim(),
        to_market: toMarket.trim(),
        vehicle_type: vehicleType,
        total_cost: cost,
        capacity_kg: cap,
        departure_at: departure ? new Date(departure).toISOString() : null,
        driver_phone: driverPhone.trim() || null,
      },
    ])
    setCreating(false)
    if (err) {
      setError(err.message)
      return
    }
    setFromVillage('')
    setToMarket('')
    setVehicleType('Auto')
    setTotalCost('')
    setCapacityKg('')
    setDeparture('')
    setDriverPhone('')
    setShowCreate(false)
    fetchPools()
  }

  const handleJoin = async (pool: Pool) => {
    setJoinError(null)
    if (!joinName.trim()) {
      setJoinError('Farmer name is required.')
      return
    }
    const weight = Number(joinWeight)
    if (!Number.isFinite(weight) || weight <= 0) {
      setJoinError('Weight must be greater than 0.')
      return
    }
    const loaded = totalWeight(pool)
    if (loaded + weight > Number(pool.capacity_kg)) {
      setJoinError('Not enough remaining capacity.')
      return
    }
    setJoining(true)
    const { error: err } = await supabase.from('transport_pool_participants').insert([
      {
        pool_id: pool.id,
        farmer_name: joinName.trim(),
        crop: joinCrop.trim() || null,
        weight_kg: weight,
      },
    ])
    setJoining(false)
    if (err) {
      setJoinError(err.message)
      return
    }
    setJoiningPoolId(null)
    setJoinName('')
    setJoinCrop('')
    setJoinWeight('')
    fetchPools()
  }

  const handleDeletePool = async (id: string) => {
    const { error: err } = await supabase.from('transport_pools').delete().eq('id', id)
    if (err) setError(err.message)
    else fetchPools()
  }

  return (
    <Card className="rounded-2xl border border-gray-100 shadow-sm bg-white overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-indigo-400 to-indigo-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-100 border border-indigo-200">
            <Truck className="h-4 w-4 text-indigo-700" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-lg font-bold text-gray-900">సామూహిక రవాణా పూలింగ్ / Shared Transport Pooling</CardTitle>
            <p className="text-xs text-gray-500">Share vehicle cost by weight</p>
          </div>
          <Button type="button" size="sm" onClick={() => setShowCreate((v) => !v)} className="bg-indigo-600 hover:bg-indigo-700 text-white">
            <Plus className="h-4 w-4 mr-1" />
            {showCreate ? 'Close' : 'Create Pool'}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg border border-red-200 p-2">{error}</p>}

        {showCreate && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 space-y-2">
            <p className="text-sm font-bold text-gray-900">Create Pool / పూల్ సృష్టించు</p>
            <div className="grid grid-cols-2 gap-2">
              <input value={fromVillage} onChange={(e) => setFromVillage(e.target.value)} placeholder="From village / ఊరు" className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900" />
              <input value={toMarket} onChange={(e) => setToMarket(e.target.value)} placeholder="To market / మార్కెట్" className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} className="h-10 rounded-xl border border-gray-200 px-2 text-sm text-gray-900">
                {VEHICLE_TYPES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              <input value={totalCost} onChange={(e) => setTotalCost(e.target.value)} placeholder="Total cost ₹" type="number" className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900" />
              <input value={capacityKg} onChange={(e) => setCapacityKg(e.target.value)} placeholder="Capacity kg" type="number" className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={departure} onChange={(e) => setDeparture(e.target.value)} type="datetime-local" className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900" />
              <input value={driverPhone} onChange={(e) => setDriverPhone(e.target.value)} placeholder="Driver phone" className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900" />
            </div>
            <Button type="button" onClick={handleCreate} disabled={creating} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
              {creating ? 'Creating...' : 'Create Pool'}
            </Button>
          </div>
        )}

        {loading ? (
          <div className="text-center py-6 text-gray-400 text-sm">Loading pools...</div>
        ) : pools.length === 0 ? (
          <div className="text-center py-6 text-gray-500 text-sm">
            <Truck className="h-5 w-5 mx-auto mb-2 text-gray-300" />
            No transport pools available right now.
          </div>
        ) : (
          <div className="space-y-3">
            {pools.map((pool) => {
              const loaded = totalWeight(pool)
              const remaining = Number(pool.capacity_kg) - loaded
              const participants = pool.transport_pool_participants || []
              const isJoining = joiningPoolId === pool.id
              return (
                <div key={pool.id} className="rounded-xl border border-gray-100 bg-gray-50/40 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                        <MapPin className="h-4 w-4 text-gray-400 flex-shrink-0" />
                        <span className="truncate">{pool.from_village} → {pool.to_market}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-500 flex-wrap">
                        <span>{pool.vehicle_type}</span>
                        <span className="inline-flex items-center gap-1">
                          <Scale className="h-3.5 w-3.5" />
                          Remaining: {Math.max(0, remaining)} kg / {pool.capacity_kg} kg
                        </span>
                        <span>Total cost: ₹{pool.total_cost}</span>
                        {pool.departure_at && <span>Departure: {new Date(pool.departure_at).toLocaleString()}</span>}
                        {pool.driver_phone && <span>Driver: {pool.driver_phone}</span>}
                      </div>
                    </div>
                    <Badge variant="outline" className="border-indigo-200 text-indigo-700 bg-indigo-50/50 shrink-0">
                      <Truck className="h-3 w-3 mr-1" />
                      Open
                    </Badge>
                  </div>

                  {participants.length > 0 && (
                    <div className="rounded-xl border border-gray-100 bg-white p-2 space-y-1">
                      <p className="text-xs font-bold text-gray-700 flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Participants</p>
                      {participants.map((p) => (
                        <div key={p.id} className="flex items-center justify-between text-xs text-gray-700">
                          <span>{p.farmer_name} {p.crop ? `(${p.crop})` : ''} — {p.weight_kg} kg</span>
                          <span className="font-semibold text-indigo-700">₹{shareFor(p, pool)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {!isJoining ? (
                    <Button type="button" size="sm" onClick={() => { setJoiningPoolId(pool.id); setJoinError(null) }} disabled={remaining <= 0} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                      <Plus className="h-4 w-4 mr-1" />
                      {remaining <= 0 ? 'Full' : 'Join Pool'}
                    </Button>
                  ) : (
                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 space-y-2">
                      {joinError && <p className="text-xs text-red-600">{joinError}</p>}
                      <div className="grid grid-cols-3 gap-2">
                        <input value={joinName} onChange={(e) => setJoinName(e.target.value)} placeholder="Farmer name" className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900" />
                        <input value={joinCrop} onChange={(e) => setJoinCrop(e.target.value)} placeholder="Crop" className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900" />
                        <input value={joinWeight} onChange={(e) => setJoinWeight(e.target.value)} placeholder="Weight kg" type="number" className="h-10 rounded-xl border border-gray-200 px-3 text-sm text-gray-900" />
                      </div>
                      <div className="flex gap-2">
                        <Button type="button" size="sm" onClick={() => handleJoin(pool)} disabled={joining} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                          {joining ? 'Joining...' : 'Confirm Join'}
                        </Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => { setJoiningPoolId(null); setJoinError(null) }}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button type="button" onClick={() => handleDeletePool(pool.id)} className="text-xs text-gray-400 hover:text-red-600">Delete pool</button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
