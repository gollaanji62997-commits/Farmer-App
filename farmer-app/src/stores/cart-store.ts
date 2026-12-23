import { create } from 'zustand'
import { CartItem, Product } from '@/types'

const CART_STORAGE_PREFIX = 'farmer_app_cart_'

function getCartStorageKey(userId: string | null | undefined): string {
  return `${CART_STORAGE_PREFIX}${userId || 'guest'}`
}

function loadCartItems(key: string): CartItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed as CartItem[]
  } catch {
    return []
  }
}

function saveCartItems(key: string, items: CartItem[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(items))
  } catch {}
}

function getInitialCartUserId(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem('ff_user')
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed?.id || parsed?.phone || parsed?.email || parsed?.name || null
  } catch {
    return null
  }
}

let activeCartKey = getCartStorageKey(getInitialCartUserId())
let loadedCartKey: string | null = activeCartKey

// Switch the cart to the given user's storage key and load their saved items.
export function switchCartUser(userId: string | null | undefined): void {
  const resolvedUserId = userId || getInitialCartUserId()
  const key = getCartStorageKey(resolvedUserId)
  if (loadedCartKey === key && activeCartKey === key) return
  activeCartKey = key
  loadedCartKey = key
  useCartStore.setState({ items: loadCartItems(key) })
}

// Clear the in-memory cart on logout and point persistence back to guest storage.
export function resetCartOnLogout(): void {
  try { saveCartItems(activeCartKey, []) } catch {}
  const key = getCartStorageKey(null)
  activeCartKey = key
  loadedCartKey = key
  useCartStore.setState({ items: [] })
}

interface CartStore {
  items: CartItem[]
  addItem: (product: Product, quantity?: number) => void
  setItems: (items: CartItem[]) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  getTotalItems: () => number
  getTotalAmount: () => number
  getItemsByFarmer: () => Record<string, CartItem[]>
}

export const useCartStore = create<CartStore>()((set, get) => {
  const applyItems = (items: CartItem[]) => {
    set({ items })
    saveCartItems(activeCartKey, items)
  }

  return {
    items: loadCartItems(activeCartKey),

    addItem: (product: Product, quantity = 1) => {
      const current = Array.isArray(get().items) ? get().items : []
      const existingItem = current.find((item) => item.product.id === product.id)

      if (existingItem) {
        const item = { ...existingItem, quantity: existingItem.quantity + quantity }
        applyItems(
          current.map((i) =>
            i.product.id === product.id ? item : i
          )
        )
        console.log("Cart item:", item)
      } else {
        const item = {
          id: product.id,
          product,
          quantity,
          farmerId: product.farmerId,
          product_id: product.id,
          crop_id: product.id,
        }
        applyItems([...current, item])
        console.log("Cart item:", item)
      }
    },

    setItems: (items: CartItem[]) => {
      applyItems(items ?? [])
    },

    removeItem: (productId: string) => {
      applyItems((get().items ?? []).filter((item) => item.product.id !== productId))
    },

    updateQuantity: (productId: string, quantity: number) => {
      if (quantity <= 0) {
        get().removeItem(productId)
        return
      }
      applyItems(
        (get().items ?? []).map((item) =>
          item.product.id === productId ? { ...item, quantity } : item
        )
      )
    },

    clearCart: () => applyItems([]),

    getTotalItems: () => {
      return (get().items ?? []).reduce((total, item) => total + item.quantity, 0)
    },

    getTotalAmount: () => {
      return (get().items ?? []).reduce(
        (total, item) => total + item.product.price * item.quantity,
        0
      )
    },

    getItemsByFarmer: () => {
      const items = get().items ?? []
      return items.reduce((acc, item) => {
        const farmerId = item.farmerId
        if (!acc[farmerId]) {
          acc[farmerId] = []
        }
        acc[farmerId].push(item)
        return acc
      }, {} as Record<string, CartItem[]>)
    },
  }
})
