import type { Crop, NewCrop } from '@/types'

export async function fetchCrops(): Promise<Crop[]> {
  const response = await fetch('/api/crops', { cache: 'no-store' })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(body?.error || 'Could not load crops')
  }
  return (body?.crops ?? []) as Crop[]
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
  return body?.crop as Crop
}
