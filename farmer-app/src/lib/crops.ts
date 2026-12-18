import { supabase } from '@/lib/supabase'
import { fetchReviewStatsByCrop } from '@/lib/reviews'
import type { Crop, CropUpdate, NewCrop } from '@/types'

type RawCrop = Record<string, unknown>

export type CropCategoryKey = 'vegetables' | 'fruits' | 'grains' | 'spices' | 'others'

export interface MarketplaceCrop extends Crop {
  village: string
  farmer_display_name: string
  farmer_phone?: string
  category_key: CropCategoryKey
  average_rating: number
  review_count: number
}

export function inferCropCategory(name: string, explicit?: string | null): CropCategoryKey {
  const explicitValue = String(explicit ?? '').toLowerCase()
  if (explicitValue) {
    if (/(vegetable|veg|కూరగాయ)/.test(explicitValue)) return 'vegetables'
    if (/(fruit|పండు|పండ్ల)/.test(explicitValue)) return 'fruits'
    if (/(grain|ధాన్య)/.test(explicitValue)) return 'grains'
    if (/(spice|masala|మసాల)/.test(explicitValue)) return 'spices'
  }
  const value = String(name ?? '').toLowerCase()
  if (/(tomato|టమాట|potato|బంగాళ|ఆలుగడ్డ|onion|ఉల్లి|brinjal|వంకాయ|okra|bhendi|బెండకాయ|spinach|పాలకూర|cabbage|carrot|క్యారెట్|beans|కాబేజీ|cucumber|దోసకాయ)/.test(value)) return 'vegetables'
  if (/(apple|mango|మామిడి|banana|అరటి|fruit|పండు|custard|సీతాఫలం|grape|ద్రాక్ష|orange|lemon|నిమ్మ)/.test(value)) return 'fruits'
  if (/(rice|బియ్యం|wheat|గోధుమ|paddy|వరి|grain|ధాన్య|maize|మొక్కజొన్న|millet|రాగి)/.test(value)) return 'grains'
  if (/(chilli|chili|మిర్చి|మిరప|pepper|మిరియాలు|turmeric|పసుపు|cumin|జీలకర్ర|coriander|కొత్తిమీర|spice|masala|మసాల)/.test(value)) return 'spices'
  return 'others'
}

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
    image_url: row.image_url !== undefined && row.image_url !== null ? String(row.image_url) : null,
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

  if (updates.image_url !== undefined) {
    if ('image_url' in row) {
      payload.image_url = updates.image_url
    } else {
      console.error('crops update skipped image_url: column does not exist in crops table')
    }
  }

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

export async function uploadCropImage(file: File): Promise<string> {
  const fileName = `${Date.now()}-${file.name}`
  const { error: uploadError } = await supabase.storage
    .from('crop-images')
    .upload(fileName, file)

  if (uploadError) {
    console.error('crop image upload error:', uploadError)
    throw new Error(uploadError.message || 'Could not upload the crop image')
  }

  const { data } = supabase.storage.from('crop-images').getPublicUrl(fileName)
  if (!data?.publicUrl) {
    console.error('crop image public URL error: empty public URL')
    throw new Error('Could not get the crop image URL')
  }
  return data.publicUrl
}

export async function deleteCrop(id: string | number): Promise<void> {
  const { error } = await supabase.from('crops').delete().eq('id', id)
  if (error) {
    console.error('crops delete error:', error)
    throw new Error(error.message || 'Could not delete the crop')
  }
}

export async function fetchMarketplaceCrops(): Promise<MarketplaceCrop[]> {
  const { data, error } = await supabase
    .from('crops')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('marketplace crops fetch error:', error)
    throw new Error(error.message || 'Could not load crops')
  }

  const rows = (data ?? []) as RawCrop[]

  const farmerIds = Array.from(
    new Set(
      rows
        .map((row) => (typeof row.farmer_id === 'string' && row.farmer_id ? row.farmer_id : null))
        .filter((id): id is string => Boolean(id)),
    ),
  )

  const profiles = new Map<string, { full_name?: string; village?: string; phone?: string }>()
  if (farmerIds.length > 0) {
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, village, phone')
      .in('id', farmerIds)
    if (profilesError) {
      console.error('marketplace profiles join fetch error:', profilesError)
    } else {
      for (const profile of profilesData ?? []) {
        profiles.set(String(profile.id), {
          full_name: profile.full_name ?? undefined,
          village: profile.village ?? undefined,
          phone: profile.phone ?? undefined,
        })
      }
    }
  }

  const crops = rows
    .filter((row) => row.is_active !== false)
    .map((row) => {
      const crop = normalizeCrop(row)
      const profile = crop.farmer_id ? profiles.get(crop.farmer_id) : undefined
      return {
        ...crop,
        image_url: crop.image_url || (typeof row.image === 'string' ? row.image : null),
        farmer_display_name: profile?.full_name || crop.farmer_name || 'Farmer',
        village: profile?.village || crop.location || '',
        farmer_phone: profile?.phone || undefined,
        category_key: inferCropCategory(crop.crop_name, crop.category),
      }
    })
    .filter((crop) => crop.crop_name.trim() !== '' && Number(crop.quantity_kg) > 0)

  const reviewStats = await fetchReviewStatsByCrop(crops.map((crop) => crop.id))
  return crops.map((crop) => {
    const stats = reviewStats.get(String(crop.id))
    return {
      ...crop,
      average_rating: stats?.average ?? 0,
      review_count: stats?.count ?? 0,
    }
  })
}
