// User Types
export type UserRole = 'FARMER' | 'BUYER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
  address?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Farmer extends User {
  role: 'FARMER';
  farmName?: string;
  farmDescription?: string;
  isVerified: boolean;
  rating: number;
  totalSales: number;
}

export interface Buyer extends User {
  role: 'BUYER';
  shippingAddresses: Address[];
  wishlist: string[];
}

export interface Admin extends User {
  role: 'ADMIN';
  permissions: string[];
}

export interface Address {
  id: string;
  label: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isDefault: boolean;
}

// Product Types
export type ProductCategory = 
  | 'VEGETABLES'
  | 'FRUITS'
  | 'DAIRY'
  | 'MEAT'
  | 'GRAINS'
  | 'HERBS'
  | 'HONEY'
  | 'OTHER';

export interface Product {
  id: string;
  name: string;
  description: string;
  category: ProductCategory;
  price: number;
  quantityStock: number;
  unit: string;
  images: string[];
  farmerId: string;
  farmer?: Farmer;
  isOrganic: boolean;
  isAvailable: boolean;
  rating: number;
  totalReviews: number;
  createdAt: Date;
  updatedAt: Date;
}

// Cart Types
export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  farmerId: string;
  product_id?: string;
  crop_id?: string;
}

export interface Cart {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
}

// Order Types
export type OrderStatus = 
  | 'PENDING'
  | 'CONFIRMED'
  | 'DISPATCHED'
  | 'DELIVERED'
  | 'CANCELLED';

export interface OrderItem {
  id: string;
  productId: string;
  product?: Product;
  quantity: number;
  price: number;
  farmerId: string;
}

export interface Order {
  id: string;
  buyerId: string;
  buyer?: Buyer;
  items: OrderItem[];
  status: OrderStatus;
  totalAmount: number;
  shippingAddress: Address;
  deliveryPartner?: string;
  trackingId?: string;
  estimatedDelivery?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Payment Types
export type PaymentMethod = 'ONLINE' | 'COD';
export type TransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';

export interface Payment {
  id: string;
  orderId: string;
  order?: Order;
  paymentMethod: PaymentMethod;
  amount: number;
  transactionStatus: TransactionStatus;
  transactionId?: string;
  timestamp: Date;
}

// Review Types
export interface Review {
  id: string;
  productId: string;
  product?: Product;
  buyerId: string;
  buyer?: Buyer;
  orderId: string;
  rating: number;
  comment?: string;
  productQualityScore: number;
  overallExperienceScore: number;
  images?: string[];
  createdAt: Date;
}

// Analytics Types
export interface SalesAnalytics {
  totalSales: number;
  totalOrders: number;
  averageOrderValue: number;
  salesByPeriod: { date: string; amount: number }[];
}

export interface ProductAnalytics {
  productId: string;
  productName: string;
  totalSold: number;
  revenue: number;
  rating: number;
}

export interface FarmerAnalytics {
  farmerId: string;
  farmerName: string;
  totalRevenue: number;
  totalOrders: number;
  averageRating: number;
  topProducts: ProductAnalytics[];
}

export interface PlatformAnalytics {
  totalUsers: number;
  totalFarmers: number;
  totalBuyers: number;
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  activeUsers: number;
  userGrowth: { date: string; count: number }[];
  salesGrowth: { date: string; amount: number }[];
}

// Crop Listing Types
export interface Crop {
  id: string | number;
  farmer_id?: string | null;
  farmer_name: string;
  crop_name: string;
  price_per_kg: number;
  quantity_kg: number;
  location: string;
  category?: string | null;
  image_url?: string | null;
  created_at: string;
}

export type NewCrop = Omit<Crop, 'id' | 'created_at'>;

export interface CropUpdate {
  name: string;
  price: number;
  quantity: number;
  category: string;
  image_url?: string;
}

// API Response Types
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
