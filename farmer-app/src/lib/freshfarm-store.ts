'use client'

export type UserRole = 'farmer' | 'buyer'

export interface UserSession {
  name: string
  email: string
  role: 'farmer' | 'buyer'
  village: string
}

export interface CropListing {
  id: string
  farmerName: string
  village: string
  crop: string
  quantityKg: number
  pricePerKg: number
  createdAt: string
  status: string
}

export interface OrderItem {
  id: string
  listingId: string
  crop: string
  quantityKg: number
  totalAmount: number
  farmerName: string
  buyerName: string
  status: 'Placed' | 'Escrow Protected' | 'In Transit' | 'Delivered'
  createdAt: string
}

export interface ChatMessage {
  id: string
  orderId: string
  senderRole: 'farmer' | 'buyer'
  text: string
  timestamp: string
}

const LISTINGS_KEY = 'ff_listings'
const ORDERS_KEY = 'ff_orders'
const CHATS_KEY = 'ff_chats'

function isBrowser(): boolean {
  return typeof window !== 'undefined'
}

function safeGet<T>(key: string): T[] {
  if (!isBrowser()) return []
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

function safeSet<T>(key: string, value: T[]): void {
  if (!isBrowser()) return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore storage errors
  }
}

function genId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

const SEED_LISTINGS: CropListing[] = [
  {
    id: 'seed-tomato-madanapalle',
    farmerName: 'Ramesh Reddy',
    village: 'Madanapalle',
    crop: 'Tomato',
    quantityKg: 250,
    pricePerKg: 18,
    createdAt: new Date().toISOString(),
    status: 'Available',
  },
  {
    id: 'seed-onion-chittoor',
    farmerName: 'Lakshmi Devi',
    village: 'Chittoor',
    crop: 'Onion',
    quantityKg: 400,
    pricePerKg: 22,
    createdAt: new Date().toISOString(),
    status: 'Available',
  },
  {
    id: 'seed-chilli-kurnool',
    farmerName: 'Venkatesh Naidu',
    village: 'Kurnool',
    crop: 'Chilli',
    quantityKg: 120,
    pricePerKg: 85,
    createdAt: new Date().toISOString(),
    status: 'Available',
  },
  {
    id: 'seed-jowar-kurnool',
    farmerName: 'Suresh Babu',
    village: 'Kurnool',
    crop: 'Jowar',
    quantityKg: 600,
    pricePerKg: 32,
    createdAt: new Date().toISOString(),
    status: 'Available',
  },
]

function seedListingsIfNeeded(): CropListing[] {
  const existing = safeGet<CropListing>(LISTINGS_KEY)
  if (existing.length > 0) return existing
  safeSet(LISTINGS_KEY, SEED_LISTINGS)
  return [...SEED_LISTINGS]
}

export function getListings(): CropListing[] {
  return seedListingsIfNeeded()
}

export function addListing(
  listing: Omit<CropListing, 'id' | 'createdAt'> & Partial<Pick<CropListing, 'id' | 'createdAt'>>,
): CropListing {
  const listings = seedListingsIfNeeded()
  const newListing: CropListing = {
    id: listing.id || genId(),
    farmerName: listing.farmerName,
    village: listing.village,
    crop: listing.crop,
    quantityKg: listing.quantityKg,
    pricePerKg: listing.pricePerKg,
    createdAt: listing.createdAt || new Date().toISOString(),
    status: listing.status || 'Available',
  }
  const next = [newListing, ...listings]
  safeSet(LISTINGS_KEY, next)
  return newListing
}

export function getOrders(): OrderItem[] {
  return safeGet<OrderItem>(ORDERS_KEY)
}

export function placeOrder(
  order: Omit<OrderItem, 'id' | 'createdAt' | 'status'> & Partial<Pick<OrderItem, 'id' | 'createdAt' | 'status'>>,
): OrderItem {
  const orders = getOrders()
  const newOrder: OrderItem = {
    id: order.id || genId(),
    listingId: order.listingId,
    crop: order.crop,
    quantityKg: order.quantityKg,
    totalAmount: order.totalAmount,
    farmerName: order.farmerName,
    buyerName: order.buyerName,
    status: order.status || 'Placed',
    createdAt: order.createdAt || new Date().toISOString(),
  }
  const next = [newOrder, ...orders]
  safeSet(ORDERS_KEY, next)
  return newOrder
}

export function updateOrderStatus(orderId: string, status: OrderItem['status']): void {
  const orders = getOrders()
  const next = orders.map((o) => (o.id === orderId ? { ...o, status } : o))
  safeSet(ORDERS_KEY, next)
}

export function getChatMessages(orderId?: string): ChatMessage[] {
  const all = safeGet<ChatMessage>(CHATS_KEY)
  if (orderId) return all.filter((m) => m.orderId === orderId)
  return all
}

export function sendChatMessage(
  message: Omit<ChatMessage, 'id' | 'timestamp'> & Partial<Pick<ChatMessage, 'id' | 'timestamp'>>,
): ChatMessage {
  const all = getChatMessages()
  const newMessage: ChatMessage = {
    id: message.id || genId(),
    orderId: message.orderId,
    senderRole: message.senderRole,
    text: message.text,
    timestamp: message.timestamp || new Date().toISOString(),
  }
  const next = [...all, newMessage]
  safeSet(CHATS_KEY, next)
  return newMessage
}