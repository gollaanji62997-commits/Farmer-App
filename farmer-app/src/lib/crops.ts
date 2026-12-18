import { supabase } from '@/lib/supabase'
import type { Crop, CropUpdate, NewCrop } from '@/types'

type RawCrop = Record<string, unknown>

export function normalizeCrop(row: RawCrop): Crop {
  return {
    id: row.id as string | number,
    farmer_id: (row.farmer_id as string | null | undefined) ?? null,
    farmer_name: String(row.farmer_name ?? ''),
    crop_name: String(row.crop_name ?? row.name ?? ''),
    price_per_kg: Number(row.price_per_kg ?? row.price ?? 0),
    quantity_kg: Number(row.quantity_kg ?? row.quantity ?? 0),
    location: String(row.location ?? ''),
    category: row.category !== undefined && row.category !== null ? String(row.category) : '',
    created_at: String(row.created_at ?? ''),
  }
}

export async function fetchCrops(): Promise<Crop[]> {
  const response = await fetch('/api/crops', { cache: 'no-store' })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(body?.error || 'Could not load crops')
  }
  const rows = (body?.crops ?? []) as RawCrop[]
  return rows.map(normalizeCrop)
}

export async function createCrop(crop: NewCrop): Promise<Crop> {
  const response = await fetch('/api/crops', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(crop),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const message = body?.error || 'Could not save the crop'
    console.error('createCrop error:', message)
    throw new Error(message)
  }
  return normalizeCrop((body?.crop ?? {}) as RawCrop)
}

export async function updateCrop(id: string | number, updates: CropUpdate): Promise<Crop> {
  const { data: existing, error: fetchError } = await supabase
    .from('crops')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError) {
    console.error('crops update lookup error:', fetchError)
    throw new Error(fetchError.message || 'Could not load the crop')
  }

  const row = (existing ?? {}) as RawCrop
  const payload: Record<string, unknown> = {}

  if ('crop_name' in row) payload.crop_name = updates.name
  else if ('name' in row) payload.name = updates.name
  else payload.crop_name = updates.name

  if ('price_per_kg' in row) payload.price_per_kg = updates.price
  else if ('price' in row) payload.price = updates.price
  else payload.price_per_kg = updates.price

  if ('quantity_kg' in row) payload.quantity_kg = updates.quantity
  else if ('quantity' in row) payload.quantity = updates.quantity
  else payload.quantity_kg = updates.quantity

  if ('category' in row) payload.category = updates.category

  const { data, error } = await supabase
    .from('crops')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('crops update error:', error)
    throw new Error(error.message || 'Could not update the crop')
  }

  return normalizeCrop((data ?? {}) as RawCrop)
}

export async function deleteCrop(id: string | number): Promise<void> {
  const { error } = await supabase.from('crops').delete().eq('id', id)
  if (error) {
    console.error('crops delete error:', error)
    throw new Error(error.message || 'Could not delete the crop')
  }
}
