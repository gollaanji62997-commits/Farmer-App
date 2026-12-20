'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Truck, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { notify } from '@/lib/notify'

type Vehicle = { key: string; name: string; capacity: string; ratePerKm: number; base: number }

const VEHICLES: Vehicle[] = [
  { key: 'auto', name: 'Auto', capacity: 'Up to 500 kg', ratePerKm: 8, base: 200 },
  { key: 'mini_truck', name: 'Mini-Truck', capacity: 'Up to 2000 kg', ratePerKm: 14, base: 400 },
  { key: 'tractor', name: 'Tractor', capacity: 'Up to 5000 kg', ratePerKm: 20, base: 600 },
]

const DRIVERS = [
  { name: 'Ravi Kumar', phone: '+91 98765 43210', vehicle: 'Mini-Truck' },
  { name: 'Suresh Reddy', phone: '+91 91234 56789', vehicle: 'Auto' },
  { name: 'Venkat Rao', phone: '+91 99887 76655', vehicle: 'Tractor' },
]

export default function LogisticsBookPage() {
  const router = useRouter()
  const [volume, setVolume] = useState('')
  const [unit, setUnit] = useState<'kg' | 'quintal'>('kg')
  const [pickupVillage, setPickupVillage] = useState('')
  const [pickupDistrict, setPickupDistrict] = useState('')
  const [destination, setDestination] = useState('')
  const [vehicle, setVehicle] = useState('auto')
  const [pooled, setPooled] = useState(false)
  const [saving, setSaving] = useState(false)
  const [booking, setBooking] = useState<any>(null)

  const distanceKm = 35
  const selectedVehicle = VEHICLES.find((v) => v.key === vehicle) || VEHICLES[0]
  const volumeKg = unit === 'quintal' ? (Number(volume) || 0) * 100 : (Number(volume) || 0)
  const baseFare = selectedVehicle.base + selectedVehicle.ratePerKm * distanceKm
  const fare = pooled ? Math.round(baseFare * 0.7) : baseFare

  const handleBook = async () => {
    if (!volume || !pickupVillage || !pickupDistrict || !destination) {
      notify('Missing details', 'Please fill all fields.', 'error')
      return
    }
    setSaving(true)
    const id = `lb-${Date.now()}`
    const driver = DRIVERS[Math.floor(Math.random() * DRIVERS.length)]
    const payload = {
      id,
      crop_volume: volumeKg,
      volume_unit: unit,
      pickup_village: pickupVillage,
      pickup_district: pickupDistrict,
      destination_mandi: destination,
      vehicle_type: vehicle,
      pooled,
      estimated_fare: fare,
      driver_name: driver.name,
      driver_phone: driver.phone,
      status: 'booked',
      created_at: new Date().toISOString(),
    }
    try {
      if (isSupabaseConfigured) {
        await supabase.from('logistics_bookings').insert(payload)
      }
    } catch {
      // local fallback
    }
    try {
      const existing = JSON.parse(localStorage.getItem('freshfarm_logistics_bookings') || '[]')
      existing.unshift(payload)
      localStorage.setItem('freshfarm_logistics_bookings', JSON.stringify(existing.slice(0, 50)))
    } catch {
      // ignore
    }
    setBooking({ ...payload, driver })
    notify('Booking confirmed', `Driver ${driver.name} assigned.`, 'success')
    setSaving(false)
  }

  if (booking) {
    return (
      <div className="min-h-screen bg-[#F7FAF7] pb-24">
        <main className="mx-auto w-full max-w-3xl px-4 pt-6">
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              <h2 className="text-xl font-bold text-gray-900">Booking Confirmed</h2>
            </div>
            <div className="space-y-2 text-sm text-gray-700">
              <p><strong>Booking ID:</strong> {booking.id}</p>
              <p><strong>Vehicle:</strong> {booking.vehicle_type}</p>
              <p><strong>Volume:</strong> {booking.crop_volume} kg</p>
              <p><strong>Pickup:</strong> {booking.pickup_village}, {booking.pickup_district}</p>
              <p><strong>Destination:</strong> {booking.destination_mandi}</p>
              <p><strong>Estimated Fare:</strong> ₹{booking.estimated_fare}</p>
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <p className="font-bold text-emerald-800">Assigned Driver</p>
                <p>{booking.driver.name}</p>
                <p className="text-emerald-700">{booking.driver.phone}</p>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button onClick={() => setBooking(null)}>New Booking</Button>
              <Button variant="outline" onClick={() => router.push('/logistics')}>Track</Button>
            </div>
          </Card>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F7FAF7] pb-24">
      <header className="mx-auto w-full max-w-3xl px-4 pt-4 flex items-center gap-2">
        <button onClick={() => router.back()} className="p-2 rounded-full hover:bg-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-gray-900">Farm Logistics Booking</h1>
            <p className="text-[11px] text-gray-500">పంట రవాణా బుకింగ్</p>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 pt-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Crop Volume</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input type="number" value={volume} onChange={(e) => setVolume(e.target.value)} placeholder="Volume" className="flex-1" />
              <select value={unit} onChange={(e) => setUnit(e.target.value as 'kg' | 'quintal')} className="rounded-md border px-2">
                <option value="kg">kg</option>
                <option value="quintal">quintal</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pickup & Destination</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input value={pickupVillage} onChange={(e) => setPickupVillage(e.target.value)} placeholder="Pickup village" />
            <Input value={pickupDistrict} onChange={(e) => setPickupDistrict(e.target.value)} placeholder="Pickup district" />
            <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Destination mandi" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vehicle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {VEHICLES.map((v) => (
                <button
                  key={v.key}
                  onClick={() => setVehicle(v.key)}
                  className={`rounded-xl border p-3 text-left text-sm ${vehicle === v.key ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200'}`}
                >
                  <p className="font-bold">{v.name}</p>
                  <p className="text-[10px] text-gray-500">{v.capacity}</p>
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={pooled} onChange={(e) => setPooled(e.target.checked)} />
              Pool Transport (share with nearby farmers) — saves ~30%
            </label>
            <div className="rounded-xl bg-gray-50 p-3 text-sm">
              <p>Estimated distance: {distanceKm} km</p>
              <p className="font-bold text-emerald-700">Estimated fare: ₹{fare}</p>
            </div>
          </CardContent>
        </Card>

        <Button className="w-full" onClick={handleBook} disabled={saving}>
          {saving ? 'Booking...' : 'Confirm Booking'}
        </Button>
      </main>
    </div>
  )
}
