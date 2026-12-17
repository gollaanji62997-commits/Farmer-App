import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CartItem, Product } from '@/types'

interface CartStore {
  items: CartItem[]
  addItem: (product: Product, quantity?: number) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  getTotalItems: () => number
  getTotalAmount: () => number
  getItemsByFarmer: () => Record<string, CartItem[]>
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product: Product, quantity = 1) => {
        const { items } = get()
        const existingItem = (Array.isArray(items) ? items : []).find((item) => item.product.id === product.id)

        if (existingItem) {
          set({
            items: (Array.isArray(items) ? items : []).map((item) =>
              item.product.id === product.id
                ? { ...item, quantity: item.quantity + quantity }
                : item
            ),
          })
        } else {
          set({
            items: [...items, {
              id: Math.random().toString(36).substring(7),
              product,
              quantity,
              farmerId: product.farmerId,
            }],
          })
        }
      },

      removeItem: (productId: string) => {
        set({ items: get().items.filter((item) => item.product.id !== productId) })
      },

      updateQuantity: (productId: string, quantity: number) => {
        if (quantity <= 0) {
          get().removeItem(productId)
          return
        }
        set({
          items: get().items.map((item) =>
            item.product.id === productId ? { ...item, quantity } : item
          ),
        })
      },

      clearCart: () => set({ items: [] }),

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0)
      },

      getTotalAmount: () => {
        return get().items.reduce(
          (total, item) => total + item.product.price * item.quantity,
          0
        )
      },

      getItemsByFarmer: () => {
        const { items } = get()
        return (Array.isArray(items) ? items : []).reduce((acc, item) => {
          const farmerId = item.farmerId
          if (!acc[farmerId]) {
            acc[farmerId] = []
          }
          acc[farmerId].push(item)
          return acc
        }, {} as Record<string, CartItem[]>)
      },
    }),
    {
      name: 'cart-storage',
    }
  )
)
