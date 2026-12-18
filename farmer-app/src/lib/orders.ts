import { supabase } from '@/lib/supabase'
import { isValidUuid } from '@/lib/utils'
import type { Address, Buyer, Order, OrderStatus, Product } from '@/types'

export interface SupabaseOrderRow {
  id: string | number
  crop_id: string | number | null
  buyer_id: string | null
  farmer_id: string | null
  quantity: number | null
  total_price: number | null
  status: string | null
  delivery_address: string | Record<string, unknown> | null
  created_at?: string | null
}

export interface NewOrderRow {
  crop_id: string | number | null
  buyer_id: string
  farmer_id: string | number | null
  quantity: number
  total_price: number
  status: 'pending'
  delivery_address: string
}

export interface RemoteOrder extends Order {
  isRemote: true
  cropName?: string
  cropImage?: string
  buyerName?: string
  buyerPhone?: string
  farmerName?: string
  farmerPhone?: string
  deliveryAddressText?: string
}

const STATUS_TO_UI: Record<string, OrderStatus> = {
  pending: 'PENDING',
  confirmed: 'CONFIRMED',
  dispatched: 'DISPATCHED',
  shipped: 'DISPATCHED',
  delivered: 'DELIVERED',
  cancelled: 'CANCELLED',
  canceled: 'CANCELLED',
}

const STATUS_TO_DB: Record<OrderStatus, string> = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  DISPATCHED: 'dispatched',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
}

export function toUiOrderStatus(status: string | null | undefined): OrderStatus {
  return STATUS_TO_UI[String(status ?? 'pending').toLowerCase()] ?? 'PENDING'
}

export function toDbOrderStatus(status: OrderStatus): string {
  return STATUS_TO_DB[status] ?? 'pending'
}

function addressToText(value: SupabaseOrderRow['delivery_address']): string {
  if (!value) return ''
  if (typeof value === 'string') return value
  try {
    return Object.values(value)
      .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
      .map(String)
      .join(', ')
  } catch {
    return String(value)
  }
}

function toUuidOrNull(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const text = String(value)
  return isValidUuid(text) ? text : null
}

export async function createOrders(rows: NewOrderRow[]): Promise<SupabaseOrderRow[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Auth getUser error:', authError)
  }
  const authBuyerId = toUuidOrNull(authData.user?.id)

  const payload = (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const buyerId = authBuyerId ?? toUuidOrNull(row.buyer_id)
      const cropId = toUuidOrNull(row.crop_id)
      const farmerId = toUuidOrNull(row.farmer_id)
      if (!cropId) {
        console.warn('Skipping non-UUID crop_id in order payload:', row.crop_id)
      }
      if (!farmerId && row.farmer_id !== null && row.farmer_id !== undefined) {
        console.warn('Non-UUID farmer_id set to null in order payload:', row.farmer_id)
      }
      return {
        crop_id: cropId,
        buyer_id: buyerId,
        farmer_id: farmerId,
        quantity: row.quantity,
        total_price: row.total_price,
        status: row.status,
        delivery_address: row.delivery_address,
      }
    })
    .filter((row): row is typeof row & { buyer_id: string } => {
      if (!row.buyer_id) {
        console.warn('Skipping order row without a valid UUID buyer_id')
        return false
      }
      return true
    })

  if (payload.length === 0) {
    console.warn('No valid order rows to insert; skipping Supabase insert')
    return []
  }

  const { data, error } = await supabase.from('orders').insert(payload).select()
  if (error) {
    console.error('orders insert error:', error)
    throw new Error(error.message || 'Could not place order')
  }
  return (data ?? []) as SupabaseOrderRow[]
}

async function resolveUuidUserId(id: string | null | undefined): Promise<string | null> {
  if (isValidUuid(id)) return id
  if (id) {
    console.warn('User id is not a valid UUID; trying Supabase Auth session instead:', id)
  }
  const { data, error } = await supabase.auth.getUser()
  if (error) {
    console.error('Auth getUser error:', error)
    return null
  }
  const authId = data.user?.id
  return isValidUuid(authId) ? authId : null
}

export async function fetchOrdersForFarmer(farmerId: string): Promise<RemoteOrder[]> {
  const resolvedFarmerId = await resolveUuidUserId(farmerId)
  if (!resolvedFarmerId) return []

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('farmer_id', resolvedFarmerId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('orders fetch error:', error)
    throw new Error(error.message || 'Could not load orders')
  }

  const rows = (data ?? []) as SupabaseOrderRow[]

  const cropIds = Array.from(
    new Set(rows.map((r) => r.crop_id).filter((id): id is string | number => id !== null && id !== undefined)),
  )
  const cropNames = new Map<string, string>()
  if (cropIds.length > 0) {
    const { data: cropsData, error: cropsError } = await supabase
      .from('crops')
      .select('id, crop_name')
      .in('id', cropIds)
    if (cropsError) {
      console.error('crops join fetch error:', cropsError)
    } else {
      for (const crop of cropsData ?? []) {
        cropNames.set(String(crop.id), String(crop.crop_name ?? ''))
      }
    }
  }

  const buyerIds = Array.from(
    new Set(rows.map((r) => r.buyer_id).filter((id): id is string => typeof id === 'string' && id.length > 0)),
  )
  const buyers = new Map<string, { full_name?: string; phone?: string; village?: string }>()
  if (buyerIds.length > 0) {
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, phone, village')
      .in('id', buyerIds)
    if (profilesError) {
      console.error('buyer profiles join fetch error:', profilesError)
    } else {
      for (const profile of profilesData ?? []) {
        buyers.set(String(profile.id), {
          full_name: profile.full_name ?? undefined,
          phone: profile.phone ?? undefined,
          village: profile.village ?? undefined,
        })
      }
    }
  }

  return rows.map((row) => {
    const created = row.created_at ? new Date(row.created_at) : new Date()
    const cropId = row.crop_id === null || row.crop_id === undefined ? '' : String(row.crop_id)
    const cropName = cropNames.get(cropId) || 'Crop'
    const quantity = Number(row.quantity) || 0
    const totalPrice = Number(row.total_price) || 0
    const pricePerUnit = quantity > 0 ? totalPrice / quantity : totalPrice
    const buyer = row.buyer_id ? buyers.get(String(row.buyer_id)) : undefined
    const buyerName = buyer?.full_name || 'Buyer'
    const deliveryText = addressToText(row.delivery_address)

    const product = {
      id: cropId,
      name: cropName,
      description: '',
      category: 'OTHER',
      price: pricePerUnit,
      quantityStock: quantity,
      unit: 'kg',
      images: [],
      farmerId: row.farmer_id ? String(row.farmer_id) : '',
      isOrganic: false,
      isAvailable: true,
      rating: 0,
      totalReviews: 0,
      createdAt: created,
      updatedAt: created,
    } as Product

    const buyerObject = {
      id: row.buyer_id ? String(row.buyer_id) : '',
      email: '',
      name: buyerName,
      role: 'BUYER',
      phone: buyer?.phone,
      address: buyer?.village,
      createdAt: created,
      updatedAt: created,
      shippingAddresses: [],
      wishlist: [],
    } as Buyer

    const shippingAddress = {
      id: `addr-${String(row.id)}`,
      label: 'Delivery',
      street: deliveryText,
      city: '',
      state: '',
      zipCode: '',
      country: '',
      isDefault: true,
    } as Address

    return {
      id: String(row.id),
      buyerId: row.buyer_id ? String(row.buyer_id) : '',
      buyer: buyerObject,
      items: [
        {
          id: `${String(row.id)}-${cropId}`,
          productId: cropId,
          product,
          quantity,
          price: pricePerUnit,
          farmerId: row.farmer_id ? String(row.farmer_id) : '',
        },
      ],
      status: toUiOrderStatus(row.status),
      totalAmount: totalPrice,
      shippingAddress,
      createdAt: created,
      updatedAt: created,
      isRemote: true,
      cropName,
      buyerName,
      buyerPhone: buyer?.phone,
      deliveryAddressText: deliveryText,
    }
  })
}

export async function fetchOrdersForBuyer(buyerId: string): Promise<RemoteOrder[]> {
  const resolvedBuyerId = await resolveUuidUserId(buyerId)
  if (!resolvedBuyerId) return []

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('buyer_id', resolvedBuyerId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('buyer orders fetch error:', error)
    throw new Error(error.message || 'Could not load orders')
  }

  const rows = (data ?? []) as SupabaseOrderRow[]

  const cropIds = Array.from(
    new Set(rows.map((r) => r.crop_id).filter((id): id is string | number => id !== null && id !== undefined)),
  )
  const crops = new Map<string, { name: string; image: string }>()
  if (cropIds.length > 0) {
    const { data: cropsData, error: cropsError } = await supabase
      .from('crops')
      .select('*')
      .in('id', cropIds)
    if (cropsError) {
      console.error('buyer crops join fetch error:', cropsError)
    } else {
      for (const crop of cropsData ?? []) {
        const raw = crop as Record<string, unknown>
        let image = ''
        if (typeof raw.image_url === 'string') image = raw.image_url
        else if (typeof raw.image === 'string') image = raw.image
        else if (Array.isArray(raw.images) && raw.images.length > 0) image = String(raw.images[0])
        crops.set(String(raw.id), {
          name: String(raw.crop_name ?? raw.name ?? 'Crop'),
          image,
        })
      }
    }
  }

  const farmerIds = Array.from(
    new Set(
      rows
        .map((r) => (typeof r.farmer_id === 'string' && r.farmer_id ? r.farmer_id : null))
        .filter((id): id is string => Boolean(id)),
    ),
  )
  const farmers = new Map<string, { full_name?: string; phone?: string }>()
  if (farmerIds.length > 0) {
    const { data: farmerProfiles, error: farmerProfilesError } = await supabase
      .from('profiles')
      .select('id, full_name, phone')
      .in('id', farmerIds)
    if (farmerProfilesError) {
      console.error('buyer orders farmer join fetch error:', farmerProfilesError)
    } else {
      for (const profile of farmerProfiles ?? []) {
        farmers.set(String(profile.id), {
          full_name: profile.full_name ?? undefined,
          phone: profile.phone ?? undefined,
        })
      }
    }
  }

  return rows.map((row) => {
    const created = row.created_at ? new Date(row.created_at) : new Date()
    const cropId = row.crop_id === null || row.crop_id === undefined ? '' : String(row.crop_id)
    const crop = crops.get(cropId)
    const cropName = crop?.name || 'Crop'
    const cropImage = crop?.image || ''
    const farmer = row.farmer_id ? farmers.get(String(row.farmer_id)) : undefined
    const quantity = Number(row.quantity) || 0
    const totalPrice = Number(row.total_price) || 0
    const pricePerUnit = quantity > 0 ? totalPrice / quantity : totalPrice
    const deliveryText = addressToText(row.delivery_address)

    const product = {
      id: cropId,
      name: cropName,
      description: '',
      category: 'OTHER',
      price: pricePerUnit,
      quantityStock: quantity,
      unit: 'kg',
      images: cropImage ? [cropImage] : [],
      farmerId: row.farmer_id ? String(row.farmer_id) : '',
      isOrganic: false,
      isAvailable: true,
      rating: 0,
      totalReviews: 0,
      createdAt: created,
      updatedAt: created,
    } as Product

    const shippingAddress = {
      id: `addr-${String(row.id)}`,
      label: 'Delivery',
      street: deliveryText,
      city: '',
      state: '',
      zipCode: '',
      country: '',
      isDefault: true,
    } as Address

    return {
      id: String(row.id),
      buyerId: row.buyer_id ? String(row.buyer_id) : '',
      items: [
        {
          id: `${String(row.id)}-${cropId}`,
          productId: cropId,
          product,
          quantity,
          price: pricePerUnit,
          farmerId: row.farmer_id ? String(row.farmer_id) : '',
        },
      ],
      status: toUiOrderStatus(row.status),
      totalAmount: totalPrice,
      shippingAddress,
      createdAt: created,
      updatedAt: created,
      isRemote: true,
      cropName,
      cropImage,
      farmerName: farmer?.full_name,
      farmerPhone: farmer?.phone,
      deliveryAddressText: deliveryText,
    }
  })
}

export async function updateOrderStatusInSupabase(orderId: string, status: OrderStatus) {
  const { data, error } = await supabase
    .from('orders')
    .update({ status: toDbOrderStatus(status) })
    .eq('id', orderId)
    .select()
    .single()

  if (error) {
    console.error('orders status update error:', error)
    throw new Error(error.message || 'Could not update order status')
  }
  return data
}
