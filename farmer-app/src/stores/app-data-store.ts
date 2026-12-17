import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Farmer, Buyer, Product, Order, OrderItem, OrderStatus, Address, UserRole } from '@/types'
import { generateId } from '@/lib/utils'

function buildFarmer(id: string, email: string, name: string, village: string, phone: string, mobItem?: Partial<Product>): Farmer {
  return {
    id,
    email,
    name,
    role: 'FARMER' as const,
    phone,
    address: village,
    avatar: `/avatars/farmer-${id}.jpg`,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date(),
    farmName: name + ' Farms',
    farmDescription: 'స్థానిక రైతు కుటుంబ సంస్థ — సస్యాహార మరియు సహజ పంటలు.',
    isVerified: true,
    rating: 4.7,
    totalSales: 0,
  }
}

function buildBuyer(id: string, email: string, name: string, city: string, phone: string): Buyer {
  return {
    id,
    email,
    name,
    role: 'BUYER' as const,
    phone,
    address: city,
    avatar: `/avatars/buyer-${id}.jpg`,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date(),
    shippingAddresses: [
      {
        id: generateId(),
        label: 'Home',
        street: 'Main Street House No.4',
        city,
        state: 'Andhra Pradesh',
        zipCode: '523001',
        country: 'India',
        isDefault: true,
      },
    ],
    wishlist: [],
  }
}

const krishnaDistrictVillage = 'కృష్ణా జిల్లా — ఉప్పలపాడు గ్రామం'
const gunturMarketTown = 'గుంటూరు మార్కెట్ ప్రాంతం'

export const seedFarmer: Farmer = buildFarmer('farmer-1', 'ramesh.kumar@freshfarm.in', 'రమేష్ కుమార్', krishnaDistrictVillage, '+91 98765 43210')
export const seedFarmer2: Farmer = buildFarmer('farmer-2', 'sita.rao@freshfarm.in', 'సీత రావు', gunturMarketTown, '+91 98765 43211')

export const seedBuyer: Buyer = buildBuyer('buyer-1', 'sarah.buyer@freshfarm.in', 'సరహ్ బైయర్', 'విజయవాడ', '+91 98765 43212')
export const seedBuyer2: Buyer = buildBuyer('buyer-2', 'rahul.verma@freshfarm.in', 'రాహుల్ వర్మా', 'తిరుపతి', '+91 98765 43213')

const baseProducts: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'తాజా పప్పుడు టమేటాలు',
    description: 'కృష్ణా జిల్లా నుండి వచ్చిన సహజ రంగు టమేటాలు, రోజువారీ సేకరణ.',
    category: 'VEGETABLES',
    price: 32.0,
    quantityStock: 60,
    unit: 'కిలోగ్రాము',
    images: ['/products/tomatoes.jpg'],
    farmerId: seedFarmer.id,
    farmer: seedFarmer,
    isOrganic: true,
    isAvailable: true,
    rating: 4.8,
    totalReviews: 124,
  },
  {
    name: 'తాజా కొలువు పండ్లు',
    description: 'గుంటూరు ప్రాంతం నుండి వచ్చిన తీవ్ర రుచి గల తాజా కొలువు పండ్లు.',
    category: 'FRUITS',
    price: 140.0,
    quantityStock: 30,
    unit: 'కిలోగ్రాము',
    images: ['/products/custard-apple.jpg'],
    farmerId: seedFarmer.id,
    farmer: seedFarmer,
    isOrganic: true,
    isAvailable: true,
    rating: 4.9,
    totalReviews: 89,
  },
  {
    name: 'సహజ పగుడు గుడ్లు',
    description: 'తోటి ఆడి పక్షుల నుండి వచ్చిన సంపూర్ణ ఆహారం లోహిత గుడ్లు.',
    category: 'DAIRY',
    price: 72.0,
    quantityStock: 120,
    unit: 'ప్యాక్ (10)',
    images: ['/products/eggs.jpg'],
    farmerId: seedFarmer.id,
    farmer: seedFarmer,
    isOrganic: true,
    isAvailable: true,
    rating: 4.7,
    totalReviews: 203,
  },
  {
    name: 'తేమ పచ్చని పాలు',
    description: 'తాజాగా సేకరించిన సహజ పాలు, కేవలం ఒక రైతు కుటుంబం నుండి.',
    category: 'DAIRY',
    price: 70.0,
    quantityStock: 40,
    unit: 'లీటర్',
    images: ['/products/milk.jpg'],
    farmerId: seedFarmer2.id,
    farmer: seedFarmer2,
    isOrganic: true,
    isAvailable: true,
    rating: 4.9,
    totalReviews: 156,
  },
  {
    name: 'తాజా పాలకూర తోకలు',
    description: 'సహజంగా పెరిగిన పాలకూర తోకలు, వేగంగా అమ్ముడవుతాయి.',
    category: 'VEGETABLES',
    price: 24.0,
    quantityStock: 50,
    unit: 'కిలోగ్రాము',
    images: ['/products/spinach.jpg'],
    farmerId: seedFarmer2.id,
    farmer: seedFarmer2,
    isOrganic: true,
    isAvailable: true,
    rating: 4.6,
    totalReviews: 78,
  },
  {
    name: 'స్థానిక తేనె',
    description: 'మొక్కల నుండి సేకరించిన శుద్ధమైన స్థానిక తేనె, కర్రలేదు.',
    category: 'HONEY',
    price: 260.0,
    quantityStock: 20,
    unit: 'జార్ (500 గ్రాములు)',
    images: ['/products/honey.jpg'],
    farmerId: seedFarmer2.id,
    farmer: seedFarmer2,
    isOrganic: true,
    isAvailable: true,
    rating: 4.9,
    totalReviews: 156,
  },
]

export const seedProducts: Product[] = (Array.isArray(baseProducts) ? baseProducts : []).map((p, idx) => ({
  ...p,
  id: `prod-${String(idx + 1).padStart(3, '0')}`,
  createdAt: new Date('2024-03-01'),
  updatedAt: new Date(),
}))

interface OrderState {
  orders: Order[]
  addOrder: (order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>) => Order
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
  getOrdersByFarmer: (farmerId: string) => Order[]
  getOrdersByBuyer: (buyerId: string) => Order[]
}

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      orders: seedInitialOrders(),

      addOrder: (order) => {
        const newOrder: Order = {
          ...order,
          id: generateId(),
          createdAt: new Date(),
          updatedAt: new Date(),
        }
        set({ orders: [...get().orders, newOrder] })
        return newOrder
      },

      updateOrderStatus: (orderId, status) => {
        set({
          orders: get()
            .orders.map((o) =>
              o.id === orderId
                ? {
                    ...o,
                    status,
                    updatedAt: new Date(),
                    ...(status === 'DELIVERED'
                      ? { deliveredAt: new Date() }
                      : {}),
                  }
                : o,
            ),
        })
      },

      getOrdersByFarmer: (farmerId) => get().orders.filter((o) => o.items.some((i) => i.farmerId === farmerId)),
      getOrdersByBuyer: (buyerId) => get().orders.filter((o) => o.buyerId === buyerId),
    }),
    { name: 'order-storage' },
  ),
)

function seedInitialOrders(): Order[] {
  const addrBuyer1: Address = {
    id: generateId(),
    label: 'Home',
    street: 'Main Street House No.4',
    city: 'విజయవాడ',
    state: 'Andhra Pradesh',
    zipCode: '523001',
    country: 'India',
    isDefault: true,
  }
  const addrBuyer2: Address = {
    id: generateId(),
    label: 'Home',
    street: 'East Main Road House No.12',
    city: 'తిరుపతి',
    state: 'Andhra Pradesh',
    zipCode: '517501',
    country: 'India',
    isDefault: true,
  }

  const tomatoes = seedProducts[0]
  const custard = seedProducts[1]
  const eggs = seedProducts[2]
  const spinach = seedProducts[4]
  const milk = seedProducts[3]
  const honey = seedProducts[5]

  return [
    {
      id: 'ORD-001',
      buyerId: seedBuyer.id,
      buyer: seedBuyer,
      items: [
        { id: generateId(), productId: tomatoes.id, product: tomatoes, quantity: 2, price: tomatoes.price, farmerId: tomatoes.farmerId },
        { id: generateId(), productId: eggs.id, product: eggs, quantity: 1, price: eggs.price, farmerId: eggs.farmerId },
      ],
      status: 'PENDING',
      totalAmount: tomatoes.price * 2 + eggs.price * 1,
      shippingAddress: addrBuyer1,
      createdAt: new Date('2024-03-10T09:00:00'),
      updatedAt: new Date('2024-03-10T09:00:00'),
    },
    {
      id: 'ORD-002',
      buyerId: seedBuyer.id,
      buyer: seedBuyer,
      items: [{ id: generateId(), productId: custard.id, product: custard, quantity: 1, price: custard.price, farmerId: custard.farmerId }],
      status: 'CONFIRMED',
      totalAmount: custard.price * 1,
      shippingAddress: addrBuyer1,
      createdAt: new Date('2024-03-09T14:00:00'),
      updatedAt: new Date('2024-03-09T15:00:00'),
    },
    {
      id: 'ORD-003',
      buyerId: seedBuyer2.id,
      buyer: seedBuyer2,
      items: [
        { id: generateId(), productId: milk.id, product: milk, quantity: 5, price: milk.price, farmerId: milk.farmerId },
        { id: generateId(), productId: spinach.id, product: spinach, quantity: 2, price: spinach.price, farmerId: spinach.farmerId },
      ],
      status: 'DISPATCHED',
      totalAmount: milk.price * 5 + spinach.price * 2,
      shippingAddress: addrBuyer2,
      deliveryPartner: 'కృష్ణా రిలియబుల్ డిలివరీ',
      trackingId: 'TRK-2024-04512',
      estimatedDelivery: new Date('2024-03-12T18:00:00'),
      createdAt: new Date('2024-03-08T10:00:00'),
      updatedAt: new Date('2024-03-10T08:00:00'),
    },
    {
      id: 'ORD-004',
      buyerId: seedBuyer2.id,
      buyer: seedBuyer2,
      items: [{ id: generateId(), productId: honey.id, product: honey, quantity: 1, price: honey.price, farmerId: honey.farmerId }],
      status: 'DELIVERED',
      totalAmount: honey.price * 1,
      shippingAddress: addrBuyer2,
      deliveredAt: new Date('2024-03-07T12:00:00'),
      createdAt: new Date('2024-03-06T11:00:00'),
      updatedAt: new Date('2024-03-07T12:00:00'),
    },
  ]
}

declare module '@/stores/app-data-store' {
  // marker
}
