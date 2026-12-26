export type ProductCategory = 'Insecticide' | 'Fungicide' | 'Fertilizer' | 'Seeds'

export interface InputProduct {
  id: string
  name: string
  category: ProductCategory
  price: number
  unit: string
  brand: string | null
  stock_count: number
  verified_qr_code: string
  shop_name: string | null
  location: string | null
  created_at: string
}

export interface CartItem {
  product: InputProduct
  quantity: number
}

export type PaymentMethod = 'COD' | 'UPI'

export interface QRVerificationResult {
  verified: boolean
  product?: InputProduct | null
  message?: string
}