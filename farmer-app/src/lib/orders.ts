import { supabase } from '@/lib/supabase'
import { isValidUuid, isValidSupabaseId } from '@/lib/utils'
import type { Address, Buyer, Order, OrderStatus, Product } from '@/types'

export interface SupabaseOrderRow {
  id: string | number
  order_code?: string | null
  crop_id: string | number | null
  buyer_id: string | null
  farmer_id: string | null
  quantity: number | null
  quantity_kg?: number | null
  total_price: number | null
  total_amount?: number | null
  status: string | null
  delivery_address: string | Record<string, unknown> | null
  delivery_otp?: string | null
  otp?: string | null
  payment_status?: string | null
  upi_ref_id?: string | null
  escrow_amount?: number | null
  escrow_released_at?: string | null
  crop_name?: string | null
  village?: string | null
  buyer_name?: string | null
  farmer_name?: string | null
  created_at?: string | null
}

export interface NewOrderRow {
  order_code?: string
  crop_id: string
  buyer_id: string
  farmer_id: string
  quantity: number
  total_price: number
  status?: string
  delivery_address: string
  delivery_otp?: string
  otp?: string
  payment_mode?: string
  payment_status?: string
  quantity_kg?: number
  price_per_kg?: number
  total_amount?: number
  crop_name?: string
  buyer_name?: string
  farmer_name?: string
  buyer_phone?: string
  farmer_phone?: string
  village?: string
  phone?: string
}

export interface RemoteOrder extends Order {
  orderCode?: string
  otp?: string
  deliveryOtp?: string
  paymentStatus?: string
  upiRefId?: string
  escrowAmount?: number
  escrowReleasedAt?: string
  isRemote: true
  cropName?: string
  village?: string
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
  const raw = String(status ?? 'pending')
  return (STATUS_TO_UI[raw.toLowerCase()] ?? raw.toUpperCase()) as OrderStatus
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

/**
 * Insert real orders for the currently authenticated Supabase user.
 * All IDs must be valid Supabase UUIDs.
 */
export async function createOrders(rows: NewOrderRow[]): Promise<SupabaseOrderRow[]> {
  const rowBuyerId = Array.isArray(rows) && rows.length > 0 ? rows[0]?.buyer_id : undefined
  let buyerId = rowBuyerId
  if (!buyerId && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem('ff_user')
      if (raw) {
        const parsed = JSON.parse(raw)
        buyerId = parsed?.id || parsed?.phone || parsed?.email || parsed?.name
      }
    } catch {
      buyerId = undefined
    }
  }
  if (!buyerId) {
    try {
      const { auth } = await import('@/lib/firebase')
      if (auth?.currentUser?.uid) buyerId = auth.currentUser.uid
    } catch {
      // ignore
    }
  }
  if (!buyerId) {
    throw new Error('Please log in to place an order.')
  }

  const safeRows = Array.isArray(rows) ? rows : []
  if (safeRows.length === 0) {
    throw new Error('Your cart is empty.')
  }

  // Resolve any missing/invalid Supabase IDs by looking up the matching crop
  // (and harvest lot) by crop name right before inserting into orders.
  const resolvedRows = await Promise.all(
    safeRows.map(async (row) => {
      let cropId = row.crop_id
      let farmerId = row.farmer_id
      const cropName = row.crop_name || 'Crop'
      if (!isValidSupabaseId(cropId) || !isValidSupabaseId(farmerId)) {
        try {
          const { data } = await supabase
            .from('crops')
            .select('id, farmer_id')
            .ilike('crop_name', cropName)
            .limit(1)
          const found = Array.isArray(data) ? data[0] : null
          if (found?.id) cropId = String(found.id)
          if (found?.farmer_id && !isValidSupabaseId(farmerId)) farmerId = String(found.farmer_id)
        } catch {
          // ignore
        }
      }
      if (!isValidSupabaseId(cropId) || !isValidSupabaseId(farmerId)) {
        try {
          const { data } = await supabase
            .from('harvest_lots')
            .select('id, farmer_id')
            .ilike('crop_name', cropName)
            .limit(1)
          const found = Array.isArray(data) ? data[0] : null
          if (found?.id) cropId = String(found.id)
          if (found?.farmer_id && !isValidSupabaseId(farmerId)) farmerId = String(found.farmer_id)
        } catch {
          // ignore
        }
      }
      return { ...row, crop_id: cropId, farmer_id: farmerId }
    }),
  )

  const payload = resolvedRows.map((row) => {
    const otp = row.delivery_otp || String(Math.floor(1000 + Math.random() * 9000))
    const status = row.status || 'pending'
    const base: Record<string, unknown> = {
      quantity: row.quantity,
      quantity_kg: row.quantity_kg ?? row.quantity,
      total_price: row.total_price,
      total_amount: row.total_amount ?? row.total_price,
      status,
      delivery_address: row.delivery_address,
      delivery_otp: otp,
      otp,
    }
    // Only send UUID-shaped values to UUID columns; never a human-readable code.
    // orders.crop_id / buyer_id / farmer_id are TEXT columns, so store the
    // identifiers verbatim (UUID or local id) to keep buyer filtering working.
    if (row.crop_id) base.crop_id = row.crop_id
    if (buyerId) base.buyer_id = String(buyerId)
    if (row.farmer_id) base.farmer_id = row.farmer_id
    if (row.payment_mode) base.payment_mode = row.payment_mode
    if (row.payment_status) base.payment_status = row.payment_status
    if (row.price_per_kg !== undefined) base.price_per_kg = row.price_per_kg
    if (row.crop_name) base.crop_name = row.crop_name
    if (row.buyer_name) base.buyer_name = row.buyer_name
    if (row.farmer_name) base.farmer_name = row.farmer_name
    if (row.buyer_phone) base.buyer_phone = row.buyer_phone
    if (row.farmer_phone) base.farmer_phone = row.farmer_phone
    if (row.village) base.village = row.village
    if (row.phone) base.phone = row.phone
    if (row.delivery_address) base.delivery_address = row.delivery_address
    return base
  })

  // Insert, retrying without any column the database does not have.
  let result: { data: any; error: any } = { data: null, error: null }
  const currentPayload = payload.map((p) => ({ ...p }))
  for (let attempt = 0; attempt < 12; attempt++) {
    result = await supabase.from('orders').insert(currentPayload).select()
    if (!result.error) break
    const msg = result.error.message || ''
    const match =
      msg.match(/Could not find the '([^']+)' column/) ||
      msg.match(/column [^.]*\.(\w+) does not exist/)
    const missingCol = match?.[1]
    if (missingCol && currentPayload.some((p) => Object.prototype.hasOwnProperty.call(p, missingCol))) {
      for (const p of currentPayload) delete p[missingCol]
      continue
    }
    if (msg.toLowerCase().includes('invalid input syntax for type uuid')) {
      // orders has no client-supplied UUID columns (id is auto-generated);
      // crop_id/buyer_id/farmer_id are TEXT, so do not drop them here.
      const uuidCols: string[] = []
      let removed = false
      for (const col of uuidCols) {
        if (currentPayload.some((p) => Object.prototype.hasOwnProperty.call(p, col))) {
          const allValid = currentPayload.every(
            (p) => !Object.prototype.hasOwnProperty.call(p, col) || isValidUuid(p[col]),
          )
          if (!allValid) {
            for (const p of currentPayload) delete p[col]
            removed = true
          }
        }
      }
      if (removed) continue
    }
    break
  }

  const { data, error } = result
  if (error) {
    console.error('orders insert error:', error)
    throw new Error(error.message || 'Could not place order')
  }
  return (data ?? []) as SupabaseOrderRow[]
}

function mapOrderRows(
  rows: SupabaseOrderRow[],
  crops: Map<string, { name: string; image: string }>,
  profiles: Map<string, { full_name?: string; phone?: string }>,
  lots: Map<string, { name: string; village?: string }> = new Map(),
  includeOtp: boolean = true,
): RemoteOrder[] {
  return rows.map((row) => {
    const created = row.created_at ? new Date(row.created_at) : new Date()
    const cropId = row.crop_id === null || row.crop_id === undefined ? '' : String(row.crop_id)
    const crop = crops.get(cropId)
    const lot = lots.get(cropId)
    const cropName =
      (typeof row.crop_name === 'string' && row.crop_name.trim()) ||
      crop?.name ||
      lot?.name ||
      'Fresh Produce'
    const village =
      (typeof row.village === 'string' && row.village.trim()) ||
      (typeof row.delivery_address === 'string' && row.delivery_address.trim()) ||
      lot?.village ||
      ''
    const cropImage = crop?.image || ''
    const quantity = Number(row.quantity) || 0
    const totalPrice = Number(row.total_price) || 0
    const pricePerUnit = quantity > 0 ? totalPrice / quantity : totalPrice
    const deliveryText = addressToText(row.delivery_address)
    const orderOtp = includeOtp ? String(row.otp ?? row.delivery_otp ?? '') : ''
    const orderCode = (typeof row.order_code === 'string' && row.order_code.trim()) || String(row.id)
    const buyerProfile = row.buyer_id ? profiles.get(String(row.buyer_id)) : undefined
    const farmerProfile = row.farmer_id ? profiles.get(String(row.farmer_id)) : undefined
    const buyerName = buyerProfile?.full_name || 'Buyer'
    const farmerName = farmerProfile?.full_name || 'Farmer'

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
      farmer: {
        id: row.farmer_id ? String(row.farmer_id) : '',
        email: '',
        name: farmerName,
        role: 'FARMER',
        phone: farmerProfile?.phone,
        address: undefined,
        createdAt: created,
        updatedAt: created,
        isVerified: true,
        rating: 0,
        totalSales: 0,
      },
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
      phone: buyerProfile?.phone,
      address: undefined,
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
      orderCode,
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
      cropImage,
      buyerName,
      buyerPhone: buyerProfile?.phone,
      farmerName,
      farmerPhone: farmerProfile?.phone,
      deliveryAddressText: deliveryText,
      village: village || deliveryText,
      otp: includeOtp ? orderOtp : '',
      deliveryOtp: includeOtp ? orderOtp : '',
      paymentStatus: typeof row.payment_status === 'string' ? row.payment_status : undefined,
      upiRefId: typeof row.upi_ref_id === 'string' ? row.upi_ref_id : undefined,
      escrowAmount: row.escrow_amount === null || row.escrow_amount === undefined ? undefined : Number(row.escrow_amount),
      escrowReleasedAt: typeof row.escrow_released_at === 'string' ? row.escrow_released_at : undefined,
    }
  })
}

async function enrichRows(rows: SupabaseOrderRow[], includeOtp: boolean = true): Promise<RemoteOrder[]> {
  if (rows.length === 0) return []

  const cropIds = Array.from(
    new Set(rows.map((r) => r.crop_id).filter((id): id is string | number => id !== null && id !== undefined)),
  )
  // crops.id is a uuid column; only send valid UUIDs to avoid 400 errors.
  const uuidCropIds = cropIds.filter((id) => isValidUuid(id))
  const crops = new Map<string, { name: string; image: string }>()
  if (uuidCropIds.length > 0) {
    try {
      const { data: cropsData, error: cropsError } = await supabase
        .from('crops')
        .select('*')
        .in('id', uuidCropIds)
      if (cropsError) {
        console.warn('crops join fetch error:', cropsError)
      } else {
        for (const crop of cropsData ?? []) {
          const raw = crop as Record<string, unknown>
          let image = ''
          if (typeof raw.image_url === 'string') image = raw.image_url
          else if (typeof raw.image === 'string') image = raw.image
          else if (Array.isArray(raw.images) && raw.images.length > 0) image = String(raw.images[0])
          crops.set(String(raw.id), {
            name: String(raw.crop_name ?? raw.name ?? 'Fresh Produce'),
            image,
          })
        }
      }
    } catch (err) {
      console.warn('crops join fetch error:', err)
    }
  }

  const profileIds = Array.from(
    new Set(
      rows
        .flatMap((r) => [r.buyer_id, r.farmer_id])
        .filter((id): id is string => typeof id === 'string' && id.length > 0 && isValidUuid(id)),
    ),
  )
  const profiles = new Map<string, { full_name?: string; phone?: string }>()
  if (profileIds.length > 0) {
    try {
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, phone')
        .in('id', profileIds)
      if (profilesError) {
        console.warn('profiles join fetch error:', profilesError)
      } else {
        for (const profile of profilesData ?? []) {
          profiles.set(String(profile.id), {
            full_name: profile.full_name ?? undefined,
            phone: profile.phone ?? undefined,
          })
        }
      }
    } catch (err) {
      console.warn('profiles join fetch error:', err)
    }
  }

  const lots = new Map<string, { name: string; village?: string }>()
  if (cropIds.length > 0) {
    try {
      const { data: lotsData } = await supabase
        .from('harvest_lots')
        .select('id, crop_name, village')
        .in('id', cropIds)
      for (const lot of lotsData ?? []) {
      const raw = lot as Record<string, unknown>
      const name = typeof raw.crop_name === 'string' ? raw.crop_name : 'Fresh Produce'
      const village =
        (typeof raw.village === 'string' && raw.village) ||
        (typeof raw.location === 'string' && raw.location) ||
        undefined
      lots.set(String(raw.id), { name, village })
    }
    } catch (err) {
      console.warn('harvest lots fetch error:', err)
    }
  }

  return mapOrderRows(rows, crops, profiles, lots, includeOtp)
}

export async function fetchOrdersForFarmer(farmerId: string): Promise<RemoteOrder[]> {
  if (!farmerId || !String(farmerId).trim()) {
    return []
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('farmer_id', farmerId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('orders fetch error:', error)
    throw new Error(error.message || 'Could not load orders')
  }

  return enrichRows((data ?? []) as SupabaseOrderRow[], false)
}

export async function fetchOrdersForBuyer(buyerId: string): Promise<RemoteOrder[]> {
  if (!buyerId) {
    return []
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('buyer_id', buyerId)
      .order('created_at', { ascending: false })

    if (error) {
      console.warn('buyer orders fetch error:', error)
      return []
    }

    return enrichRows((data ?? []) as SupabaseOrderRow[], true)
  } catch (err) {
    console.warn('buyer orders fetch exception:', err)
    return []
  }
}

export async function fetchAllOrders(): Promise<RemoteOrder[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('all orders fetch error:', error)
    throw new Error(error.message || 'Could not load orders')
  }

  return enrichRows((data ?? []) as SupabaseOrderRow[])
}

export async function updateOrderStatusInSupabase(orderId: string, status: OrderStatus) {
  if (!isValidUuid(orderId)) {
    throw new Error('Invalid order ID.')
  }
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

export async function fetchBuyerOrderOtpMap(): Promise<Record<string, string>> {
  // Plain OTPs are no longer stored server-side (only a SHA-256 hash is).
  // Buyers keep the plain OTP returned at payment time in local storage.
  return {}
}
