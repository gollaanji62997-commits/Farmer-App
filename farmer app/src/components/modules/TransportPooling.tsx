'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Truck, MapPin, Plus, CheckCircle, Scale, LocateFixed, X } from 'lucide-react'

type LorryRow = {
  id: string
  route: string
  capacityLeft: number
  capacityUnit: string
  costPerQuintal: string
}

const SEED_LORRY_DATA: LorryRow[] = [
  { id: 'L-1', route: 'Vizag → Anakapalle', capacityLeft: 5, capacityUnit: 'quintals', costPerQuintal: '₹500 per quintal' },
  { id: 'L-2', route: 'Visakhapatnam → MVP Rythu Bazaar', capacityLeft: 12, capacityUnit: 'quintals', costPerQuintal: '₹480 per quintal' },
  { id: 'L-3', route: 'Gajuwaka → Anakapalle', capacityLeft: 8, capacityUnit: 'quintals', costPerQuintal: '₹520 per quintal' },
]

const STORAGE_KEY = 'freshfarm_transport_requests'
const JOIN_DEDUCTION = 5

function cloneLorries(list: LorryRow[]): LorryRow[] {
  return (Array.isArray(list) ? list : []).map((l) => ({ ...l }))
}

function loadLorries(): LorryRow[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as unknown
      if (Array.isArray(parsed)) {
        const coerced = parsed as any[]
        if ((Array.isArray(coerced) ? coerced.length : 0) && (Array.isArray(coerced) ? coerced : []).every((item) => item && typeof item === 'object' && 'id' in item)) {
          return coerced as LorryRow[]
        }
      }
    }
  } catch {}
  return cloneLorries(SEED_LORRY_DATA)
}

function saveLorries(list: LorryRow[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cloneLorries(list)))
  } catch {}
}

function formatCapacity(unit: string, value: number): string {
  return `${Math.max(0, value)} ${unit}`
}

function joinLorry(list: LorryRow[], id: string): { updated: LorryRow[]; changed: boolean } {
  const target = (Array.isArray(list) ? list : []).find((l) => l.id === id)
  if (!target) return { updated: list, changed: false }
  const current = target.capacityLeft ?? 0
  if (current < JOIN_DEDUCTION) return { updated: list, changed: false }
  const updated = (Array.isArray(list) ? list : []).map((l) => {
    if (l.id === id) return { ...l, capacityLeft: current - JOIN_DEDUCTION }
    return l
  })
  return { updated, changed: true }
}

function undoJoin(list: LorryRow[], id: string): LorryRow[] {
  return (Array.isArray(list) ? list : []).map((l) => {
    if (l.id === id) {
      const current = l.capacityLeft ?? 0
      return { ...l, capacityLeft: Math.max(0, current + JOIN_DEDUCTION) }
    }
    return l
  })
}

export default function TransportPooling() {
  const [lorries, setLorries] = useState<LorryRow[]>([])
  const [joinedLorryIds, setJoinedLorryIds] = useState<string[]>([])
  const [loc, setLoc] = useState<{ latitude: number; longitude: number } | null>(null)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [locationLoading, setLocationLoading] = useState(true)

  useEffect(() => {
    setLorries(loadLorries())
  }, [])

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation not supported by this browser.')
      setLocationLoading(false)
      return
    }
    const controller = new AbortController()
    setLocationLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (controller.signal.aborted) return
        setLoc({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
        setLocationError(null)
        setLocationLoading(false)
      },
      () => {
        if (controller.signal.aborted) return
        setLocationError('Location access denied. Showing nearby pools only.')
        setLocationLoading(false)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return
      if (event.newValue == null) {
        setLorries(loadLorries())
        return
      }
      try {
        const parsed = JSON.parse(event.newValue) as unknown
        if (!Array.isArray(parsed)) {
          setLorries(loadLorries())
          return
        }
        const coerced = parsed as any[]
        if (!(Array.isArray(coerced) ? coerced.length : 0) || !(Array.isArray(coerced) ? coerced : []).every((item) => item && typeof item === 'object' && 'id' in item)) {
          setLorries(loadLorries())
          return
        }
        setLorries(coerced as LorryRow[])
      } catch {
        setLorries(loadLorries())
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const persistLorries = (next: LorryRow[]) => {
    setLorries(next)
    saveLorries(next)
  }

  const handleJoinPool = (lorry: LorryRow) => {
    if (joinedLorryIds.includes(lorry.id)) return
    const { updated, changed } = joinLorry(lorries, lorry.id)
    if (!changed) return
    setJoinedLorryIds((prev) => [...prev, lorry.id])
    persistLorries(updated)
  }

  const handleUndoJoin = (lorryId: string) => {
    if (!joinedLorryIds.includes(lorryId)) return
    const restored = undoJoin(lorries, lorryId)
    setJoinedLorryIds((prev) => (Array.isArray(prev) ? prev : []).filter((id) => id !== lorryId))
    persistLorries(restored)
  }

  const handleReset = () => {
    persistLorries(cloneLorries(SEED_LORRY_DATA))
    setJoinedLorryIds([])
  }

  const joinedCount = (Array.isArray(joinedLorryIds) ? joinedLorryIds.length : 0)

  return (
    <Card className="rounded-2xl border border-gray-100 shadow-sm bg-white overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-indigo-400 to-indigo-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-100 border border-indigo-200">
            <Truck className="h-4 w-4 text-indigo-700" />
          </div>
          <div>
            <CardTitle className="text-lg font-bold text-gray-900">Shared Transport Pooling</CardTitle>
            <p className="text-xs text-gray-500">Share lorry capacity and reduce transport cost</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2 text-xs text-gray-500 flex-wrap">
          {locationLoading ? (
            <>
              <LocateFixed className="h-3.5 w-3.5 animate-pulse" />
              Detecting location...
            </>
          ) : loc ? (
            <>
              <LocateFixed className="h-3.5 w-3.5" />
              Your location: {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
            </>
          ) : (
            <>
              <LocateFixed className="h-3.5 w-3.5" />
              {locationError}
            </>
          )}
        </div>

        {!(Array.isArray(lorries) ? lorries.length : 0) ? (
          <div className="text-center py-6 text-gray-500 text-sm">
            <Truck className="h-5 w-5 mx-auto mb-2 text-gray-300" />
            No transport pools available right now.
          </div>
        ) : (
          <div className="space-y-3">
            {(Array.isArray(lorries) ? lorries : []).map((lorry) => {
              const isJoined = joinedLorryIds.includes(lorry.id)
              const capacityLeft = lorry.capacityLeft ?? 0
              const canJoin = capacityLeft >= JOIN_DEDUCTION
              return (
                <div key={lorry.id} className="rounded-xl border border-gray-100 bg-gray-50/40 p-4">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                        <MapPin className="h-4 w-4 text-gray-400 flex-shrink-0" />
                        <span className="truncate">{lorry.route}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-1.5 text-xs text-gray-500 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Scale className="h-3.5 w-3.5" />
                          Capacity left: {formatCapacity(lorry.capacityUnit || 'quintals', capacityLeft)}
                        </span>
                        <span className="font-medium text-gray-700">{lorry.costPerQuintal}</span>
                      </div>
                    </div>
                    <Badge variant="outline" className="border-indigo-200 text-indigo-700 bg-indigo-50/50 shrink-0">
                      <Truck className="h-3 w-3 mr-1" />
                      Open Pool
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    {isJoined ? (
                      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
                        <CheckCircle className="h-4 w-4" />
                        Joined
                        <button
                          type="button"
                          onClick={() => handleUndoJoin(lorry.id)}
                          className="ml-2 inline-flex items-center gap-1 text-xs text-gray-500 hover:text-red-600"
                          aria-label={`Undo join for ${lorry.route}`}
                        >
                          <X className="h-3 w-3" />
                          Undo
                        </button>
                      </div>
                    ) : canJoin ? (
                      <Button
                        className="rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-200/40"
                        onClick={() => handleJoinPool(lorry)}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Join Pool
                      </Button>
                    ) : (
                      <Button className="rounded-2xl border border-gray-200 text-gray-400 bg-white hover:bg-gray-50" disabled>
                        <Plus className="h-4 w-4 mr-2" />
                        Full
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-gray-400 pt-1 border-t border-gray-100">
          <span className="inline-flex items-center gap-1">
            <Truck className="h-3 w-3" />
            {joinedCount === 1 ? `1 pool joined` : `${joinedCount} pools joined`}
            {joinedCount > 0 ? ` · saved to ${STORAGE_KEY}` : '· shared via localStorage'}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="h-3.5 w-3.5 mr-1" />
            Reset pools
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
