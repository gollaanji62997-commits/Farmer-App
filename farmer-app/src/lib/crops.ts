import { supabase } from '@/lib/supabase'
import { isValidUuid } from '@/lib/utils'
import { fetchReviewStatsByCrop } from '@/lib/reviews'
import type { Crop, CropUpdate, NewCrop } from '@/types'

type RawCrop = Record<string, unknown>

export type CropCategoryKey = 'vegetables' | 'fruits' | 'grains' | 'spices' | 'others'

export interface MarketplaceCrop extends Crop {
  village: string
  farmer_display_name: string
  farmer_phone?: string
  farmer_verified?: boolean
  category_key: CropCategoryKey
  average_rating: number
  review_count: number
  lat?: number
  lng?: number
  latitude?: number
  longitude?: number
  district?: string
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

  // Only query profiles with UUID ids to avoid 400 errors from non-UUID
  // (e.g. Firebase) farmer ids stored in the crops table.
  const uuidFarmerIds = farmerIds.filter((id) => isValidUuid(id))

  const profiles = new Map<string, { full_name?: string; phone?: string; is_verified?: boolean }>()
  if (uuidFarmerIds.length > 0) {
    try {
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, phone, is_verified')
        .in('id', uuidFarmerIds)
      if (profilesError) {
        console.warn('marketplace profiles lookup skipped:', profilesError)
      } else {
        for (const profile of profilesData ?? []) {
          profiles.set(String(profile.id), {
            full_name: profile.full_name ?? undefined,
            phone: profile.phone ?? undefined,
            is_verified: (profile as any).is_verified === true,
          })
        }
      }
    } catch (err) {
      console.warn('marketplace profiles lookup error:', err)
    }
  }

  const crops = rows
    .filter((row) => row.is_active !== false)
    .map((row) => {
      const crop = normalizeCrop(row)
      const profile = crop.farmer_id ? profiles.get(crop.farmer_id) : undefined
      const latRaw = row.lat ?? row.latitude ?? row.location_lat ?? row.location_latitude
      const lngRaw = row.lng ?? row.longitude ?? row.location_lng ?? row.location_longitude
      return {
        ...crop,
        image_url: crop.image_url || (typeof row.image === 'string' ? row.image : null),
        farmer_display_name: profile?.full_name || crop.farmer_name || 'Farmer',
        village: crop.location || '',
        farmer_phone: profile?.phone || undefined,
        farmer_verified: profile?.is_verified === true,
        category_key: inferCropCategory(crop.crop_name, crop.category),
        lat: typeof latRaw === 'number' ? latRaw : (latRaw !== undefined && latRaw !== null ? Number(latRaw) : undefined),
        lng: typeof lngRaw === 'number' ? lngRaw : (lngRaw !== undefined && lngRaw !== null ? Number(lngRaw) : undefined),
        latitude: typeof latRaw === 'number' ? latRaw : (latRaw !== undefined && latRaw !== null ? Number(latRaw) : undefined),
        longitude: typeof lngRaw === 'number' ? lngRaw : (lngRaw !== undefined && lngRaw !== null ? Number(lngRaw) : undefined),
        district: typeof row.district === 'string' ? row.district : undefined,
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

// --- Mandi crop catalog (100+ Indian & AP crops) ---
export type MandiCropCategory = 'Vegetables' | 'Fruits' | 'Cereals' | 'Pulses' | 'Spices' | 'Oilseeds' | 'Commercial' | 'Flowers'
export interface MandiCatalogCrop {
  id: string
  nameEn: string
  nameTe: string
  category: MandiCropCategory
  icon: string
  varieties: string[]
}
export const MANDI_CROP_CATALOG: MandiCatalogCrop[] = [
  { id: "tomato", nameEn: "Tomato", nameTe: "టమోటా", category: "Vegetables", icon: "\ud83c\udf45", varieties: ["Nati Tomato (నాటు)", "Hybrid Tomato", "Deshi Tomato", "Tomato Red Regular", "All Varieties"] },
  { id: "chilli", nameEn: "Chilli", nameTe: "మిర్చి", category: "Vegetables", icon: "\ud83c\udf36\ufe0f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "onion", nameEn: "Onion", nameTe: "ఉల్లిపాయ", category: "Vegetables", icon: "\ud83e\uddc5", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "ridge-gourd", nameEn: "Ridge Gourd", nameTe: "బీరకాయ", category: "Vegetables", icon: "\ud83e\udd52", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "brinjal", nameEn: "Brinjal", nameTe: "వంకాయ", category: "Vegetables", icon: "\ud83c\udf46", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "okra", nameEn: "Okra", nameTe: "బెండకాయ", category: "Vegetables", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "cabbage", nameEn: "Cabbage", nameTe: "క్యాబేజీ", category: "Vegetables", icon: "\ud83e\udd6c", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "cauliflower", nameEn: "Cauliflower", nameTe: "కాలీఫ్లవర్", category: "Vegetables", icon: "\ud83e\udd66", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "carrot", nameEn: "Carrot", nameTe: "క్యారెట్", category: "Vegetables", icon: "\ud83e\udd55", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "beetroot", nameEn: "Beetroot", nameTe: "బీట్రూట్", category: "Vegetables", icon: "\ud83e\udeda", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "radish", nameEn: "Radish", nameTe: "ముల్లంగి", category: "Vegetables", icon: "\ud83c\udf31", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "spinach", nameEn: "Spinach", nameTe: "పాలకూర", category: "Vegetables", icon: "\ud83e\udd6c", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "amaranth", nameEn: "Amaranth", nameTe: "తోటకూర", category: "Vegetables", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "coriander", nameEn: "Coriander", nameTe: "కొత్తిమీర", category: "Vegetables", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "mint", nameEn: "Mint", nameTe: "పుదీనా", category: "Vegetables", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "fenugreek", nameEn: "Fenugreek", nameTe: "మెంతులు", category: "Vegetables", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "french-beans", nameEn: "French Beans", nameTe: "బీన్స్", category: "Vegetables", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "cluster-beans", nameEn: "Cluster Beans", nameTe: "గోరుచిక్కుడు", category: "Vegetables", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "bottle-gourd", nameEn: "Bottle Gourd", nameTe: "సొరకాయ", category: "Vegetables", icon: "\ud83e\udd52", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "bitter-gourd", nameEn: "Bitter Gourd", nameTe: "కాకరకాయ", category: "Vegetables", icon: "\ud83e\udd52", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "snake-gourd", nameEn: "Snake Gourd", nameTe: "పొట్లకాయ", category: "Vegetables", icon: "\ud83e\udd52", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "sponge-gourd", nameEn: "Sponge Gourd", nameTe: "నేతి బీర", category: "Vegetables", icon: "\ud83e\udd52", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "pumpkin", nameEn: "Pumpkin", nameTe: "గుమ్మడికాయ", category: "Vegetables", icon: "\ud83c\udf83", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "ash-gourd", nameEn: "Ash Gourd", nameTe: "బూదిద గుమ్మడి", category: "Vegetables", icon: "\ud83e\udd52", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "cucumber", nameEn: "Cucumber", nameTe: "దోసకాయ", category: "Vegetables", icon: "\ud83e\udd52", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "drumstick", nameEn: "Drumstick", nameTe: "మునగకాయ", category: "Vegetables", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "capsicum", nameEn: "Capsicum", nameTe: "క్యాప్సికమ్", category: "Vegetables", icon: "\ud83e\uded1", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "green-peas", nameEn: "Green Peas", nameTe: "బఠానీ", category: "Vegetables", icon: "\ud83d\udfe2", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "potato", nameEn: "Potato", nameTe: "బంగాళాదుంప", category: "Vegetables", icon: "\ud83e\udd54", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "sweet-potato", nameEn: "Sweet Potato", nameTe: "చిలగడదుంప", category: "Vegetables", icon: "\ud83c\udf60", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "tapioca", nameEn: "Tapioca", nameTe: "కర్రపెండలం", category: "Vegetables", icon: "\ud83e\udd54", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "yam", nameEn: "Yam", nameTe: "కంద", category: "Vegetables", icon: "\ud83e\udd54", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "colocasia", nameEn: "Colocasia", nameTe: "చామదుంప", category: "Vegetables", icon: "\ud83e\udd54", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "turnip", nameEn: "Turnip", nameTe: "టర్నిప్", category: "Vegetables", icon: "\ud83c\udf31", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "lettuce", nameEn: "Lettuce", nameTe: "లెట్యూస్", category: "Vegetables", icon: "\ud83e\udd6c", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "broccoli", nameEn: "Broccoli", nameTe: "బ్రోకలీ", category: "Vegetables", icon: "\ud83e\udd66", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "garlic", nameEn: "Garlic", nameTe: "వెల్లుల్లి", category: "Vegetables", icon: "\ud83e\uddc4", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "ginger", nameEn: "Ginger", nameTe: "అల్లం", category: "Vegetables", icon: "\ud83e\udeda", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "ivy-gourd", nameEn: "Ivy Gourd", nameTe: "దొండకాయ", category: "Vegetables", icon: "\ud83e\udd52", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "tinda", nameEn: "Tinda", nameTe: "టిండా", category: "Vegetables", icon: "\ud83e\udd52", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "banana", nameEn: "Banana", nameTe: "అరటి", category: "Fruits", icon: "\ud83c\udf4c", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "mango", nameEn: "Mango", nameTe: "మామిడి", category: "Fruits", icon: "\ud83e\udd6d", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "papaya", nameEn: "Papaya", nameTe: "బొప్పాయి", category: "Fruits", icon: "\ud83c\udf48", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "guava", nameEn: "Guava", nameTe: "జామ", category: "Fruits", icon: "\ud83c\udf48", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "pomegranate", nameEn: "Pomegranate", nameTe: "దానిమ్మ", category: "Fruits", icon: "\ud83c\udf4e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "grapes", nameEn: "Grapes", nameTe: "ద్రాక్ష", category: "Fruits", icon: "\ud83c\udf47", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "orange", nameEn: "Orange", nameTe: "నారింజ", category: "Fruits", icon: "\ud83c\udf4a", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "sweet-lime", nameEn: "Sweet Lime", nameTe: "బత్తాయి", category: "Fruits", icon: "\ud83c\udf4a", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "lemon", nameEn: "Lemon", nameTe: "నిమ్మ", category: "Fruits", icon: "\ud83c\udf4b", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "watermelon", nameEn: "Watermelon", nameTe: "పుచ్చకాయ", category: "Fruits", icon: "\ud83c\udf49", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "muskmelon", nameEn: "Muskmelon", nameTe: "ఖర్బూజ", category: "Fruits", icon: "\ud83c\udf48", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "pineapple", nameEn: "Pineapple", nameTe: "అనాస", category: "Fruits", icon: "\ud83c\udf4d", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "custard-apple", nameEn: "Custard Apple", nameTe: "సీతాఫలం", category: "Fruits", icon: "\ud83c\udf48", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "sapota", nameEn: "Sapota", nameTe: "సపోటా", category: "Fruits", icon: "\ud83c\udf48", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "jackfruit", nameEn: "Jackfruit", nameTe: "పనస", category: "Fruits", icon: "\ud83c\udf48", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "coconut", nameEn: "Coconut", nameTe: "కొబ్బరి", category: "Fruits", icon: "\ud83e\udd65", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "amla", nameEn: "Amla", nameTe: "ఉసిరి", category: "Fruits", icon: "\ud83d\udfe2", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "fig", nameEn: "Fig", nameTe: "అంజీర", category: "Fruits", icon: "\ud83c\udf48", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "dragon-fruit", nameEn: "Dragon Fruit", nameTe: "డ్రాగన్ ఫ్రూట్", category: "Fruits", icon: "\ud83d\udc09", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "avocado", nameEn: "Avocado", nameTe: "అవకాడో", category: "Fruits", icon: "\ud83e\udd51", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "paddy", nameEn: "Paddy", nameTe: "వరి", category: "Cereals", icon: "\ud83c\udf5a", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "maize", nameEn: "Maize", nameTe: "మొక్కజొన్న", category: "Cereals", icon: "\ud83c\udf3d", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "jowar", nameEn: "Jowar", nameTe: "జొన్న", category: "Cereals", icon: "\ud83c\udf3e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "bajra", nameEn: "Bajra", nameTe: "సజ్జ", category: "Cereals", icon: "\ud83c\udf3e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "ragi", nameEn: "Ragi", nameTe: "రాగి", category: "Cereals", icon: "\ud83c\udf3e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "wheat", nameEn: "Wheat", nameTe: "గోధుమ", category: "Cereals", icon: "\ud83c\udf3e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "barley", nameEn: "Barley", nameTe: "బార్లీ", category: "Cereals", icon: "\ud83c\udf3e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "oats", nameEn: "Oats", nameTe: "ఓట్స్", category: "Cereals", icon: "\ud83c\udf3e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "foxtail-millet", nameEn: "Foxtail Millet", nameTe: "కొర్ర", category: "Cereals", icon: "\ud83c\udf3e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "little-millet", nameEn: "Little Millet", nameTe: "సామ", category: "Cereals", icon: "\ud83c\udf3e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "kodo-millet", nameEn: "Kodo Millet", nameTe: "అరికెలు", category: "Cereals", icon: "\ud83c\udf3e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "barnyard-millet", nameEn: "Barnyard Millet", nameTe: "ఊదలు", category: "Cereals", icon: "\ud83c\udf3e", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "red-gram", nameEn: "Red Gram", nameTe: "కంది", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "bengal-gram", nameEn: "Bengal Gram", nameTe: "శనగ", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "green-gram", nameEn: "Green Gram", nameTe: "పెసర", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "black-gram", nameEn: "Black Gram", nameTe: "మినుము", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "lentil", nameEn: "Lentil", nameTe: "మసూర్", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "cowpea", nameEn: "Cowpea", nameTe: "అలసంద", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "horse-gram", nameEn: "Horse Gram", nameTe: "ఉలవలు", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "soybean", nameEn: "Soybean", nameTe: "సోయాబీన్", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "dry-peas", nameEn: "Dry Peas", nameTe: "బఠానీ పప్పు", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "moth-bean", nameEn: "Moth Bean", nameTe: "మోత్", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "guar", nameEn: "Guar", nameTe: "గ్వార్", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "rajma", nameEn: "Rajma", nameTe: "రాజ్మా", category: "Pulses", icon: "\ud83e\uded8", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "turmeric", nameEn: "Turmeric", nameTe: "పసుపు", category: "Spices", icon: "\ud83d\udfe1", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "red-chilli-dry", nameEn: "Red Chilli Dry", nameTe: "ఎండు మిర్చి", category: "Spices", icon: "\ud83c\udf36\ufe0f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "black-pepper", nameEn: "Black Pepper", nameTe: "మిరియాలు", category: "Spices", icon: "\u26ab", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "cardamom", nameEn: "Cardamom", nameTe: "ఏలకులు", category: "Spices", icon: "\ud83d\udfe2", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "cumin", nameEn: "Cumin", nameTe: "జీలకర్ర", category: "Spices", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "coriander-seed", nameEn: "Coriander Seed", nameTe: "ధనియాలు", category: "Spices", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "fenugreek-seed", nameEn: "Fenugreek Seed", nameTe: "మెంతులు", category: "Spices", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "mustard", nameEn: "Mustard", nameTe: "ఆవాలు", category: "Spices", icon: "\ud83d\udfe1", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "clove", nameEn: "Clove", nameTe: "లవంగాలు", category: "Spices", icon: "\ud83c\udf42", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "cinnamon", nameEn: "Cinnamon", nameTe: "దాల్చిన చెక్క", category: "Spices", icon: "\ud83c\udf42", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "dry-ginger", nameEn: "Dry Ginger", nameTe: "ఎండు అల్లం", category: "Spices", icon: "\ud83e\udeda", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "nutmeg", nameEn: "Nutmeg", nameTe: "జాజికాయ", category: "Spices", icon: "\ud83c\udf42", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "groundnut", nameEn: "Groundnut", nameTe: "వేరుశనగ", category: "Oilseeds", icon: "\ud83e\udd5c", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "sunflower", nameEn: "Sunflower", nameTe: "పొద్దుతిరుగుడు", category: "Oilseeds", icon: "\ud83c\udf3b", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "sesame", nameEn: "Sesame", nameTe: "నువ్వులు", category: "Oilseeds", icon: "\u26aa", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "castor", nameEn: "Castor", nameTe: "ఆముదం", category: "Oilseeds", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "safflower", nameEn: "Safflower", nameTe: "కుసుమ", category: "Oilseeds", icon: "\ud83c\udf38", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "niger", nameEn: "Niger", nameTe: "నైజర్", category: "Oilseeds", icon: "\ud83c\udf42", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "linseed", nameEn: "Linseed", nameTe: "అవిసె", category: "Oilseeds", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "oil-palm", nameEn: "Oil Palm", nameTe: "ఆయిల్ పామ్", category: "Oilseeds", icon: "\ud83c\udf34", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "cotton", nameEn: "Cotton", nameTe: "పత్తి", category: "Commercial", icon: "\u2601\ufe0f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "sugarcane", nameEn: "Sugarcane", nameTe: "చెరకు", category: "Commercial", icon: "\ud83c\udf6c", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "tobacco", nameEn: "Tobacco", nameTe: "పొగాకు", category: "Commercial", icon: "\ud83c\udf42", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "tea", nameEn: "Tea", nameTe: "టీ", category: "Commercial", icon: "\ud83c\udf43", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "coffee", nameEn: "Coffee", nameTe: "కాఫీ", category: "Commercial", icon: "\u2615", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "rubber", nameEn: "Rubber", nameTe: "రబ్బరు", category: "Commercial", icon: "\ud83c\udf33", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "jute", nameEn: "Jute", nameTe: "జనపనార", category: "Commercial", icon: "\ud83c\udf3f", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "areca-nut", nameEn: "Areca Nut", nameTe: "వక్క", category: "Commercial", icon: "\ud83c\udf30", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "marigold", nameEn: "Marigold", nameTe: "బంతి పువ్వు", category: "Flowers", icon: "\ud83c\udf3c", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "jasmine", nameEn: "Jasmine", nameTe: "మల్లె", category: "Flowers", icon: "\ud83e\udd0d", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "rose", nameEn: "Rose", nameTe: "గులాబీ", category: "Flowers", icon: "\ud83c\udf39", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "chrysanthemum", nameEn: "Chrysanthemum", nameTe: "చామంతి", category: "Flowers", icon: "\ud83c\udf38", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "tuberose", nameEn: "Tuberose", nameTe: "నేల సంపంగి", category: "Flowers", icon: "\ud83e\udd0d", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "crossandra", nameEn: "Crossandra", nameTe: "కనకాంబరం", category: "Flowers", icon: "\ud83c\udf3a", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "lotus", nameEn: "Lotus", nameTe: "తామర", category: "Flowers", icon: "\ud83e\udeb7", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
  { id: "hibiscus", nameEn: "Hibiscus", nameTe: "మందారం", category: "Flowers", icon: "\ud83c\udf3a", varieties: ["Local", "Hybrid", "Improved", "All Varieties"] },
]
export const crops = MANDI_CROP_CATALOG
export const CROPS = MANDI_CROP_CATALOG
export const MANDI_CROPS_LIST = MANDI_CROP_CATALOG
export type CropItem = MandiCatalogCrop
export default MANDI_CROP_CATALOG
