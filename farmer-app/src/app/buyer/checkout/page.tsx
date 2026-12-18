'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCartStore } from '@/stores/cart-store'
import { useAuthStore } from '@/stores/auth-store'
import { useOrderStore } from '@/stores/app-data-store'
import { useI18nStore } from '@/stores/i18n-store'
import { supabase } from '@/lib/supabase'
import { createOrders } from '@/lib/orders'
import { notify } from '@/lib/notify'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { CheckCircle, CreditCard, Truck, MapPin } from 'lucide-react'
import { formatCurrency, isValidUuid } from '@/lib/utils'
import type { Buyer } from '@/types'

export default function CheckoutPage() {
  const router = useRouter()
  const { items, getTotalAmount, clearCart } = useCartStore()
  const { user } = useAuthStore()
  const addLocalOrder = useOrderStore((s) => s.addOrder)
  const lang = useI18nStore((s) => s.lang)
  
  const [step, setStep] = useState(1)
  const [paymentMethod, setPaymentMethod] = useState<'ONLINE' | 'COD'>('ONLINE')
  const [address, setAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
  })
  const [isProcessing, setIsProcessing] = useState(false)

  const subtotal = getTotalAmount()
  const shipping = subtotal > 50 ? 0 : 5.99
  const total = subtotal + shipping

  const steps = [
    { number: 1, label: 'Shipping', icon: MapPin },
    { number: 2, label: 'Payment', icon: CreditCard },
    { number: 3, label: 'Confirm', icon: CheckCircle },
  ]

  const handlePlaceOrder = async () => {
    if (isProcessing) return
    setIsProcessing(true)
    try {
      let supabaseUserId: string | undefined
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser()
        if (authError) {
          console.error('Auth getUser error:', authError)
        }
        supabaseUserId = authData.user?.id
      } catch (err) {
        console.error('Auth getUser error:', err)
      }

      // Prefer the Supabase Auth session ID. Fall back to the app auth store
      // so custom/demo logins still work without a Supabase session.
      const buyerId = supabaseUserId || user?.id || null
      const isAppLoggedIn = Boolean(user || supabaseUserId)
      if (!buyerId || !isAppLoggedIn) {
        notify(
          lang === 'te' ? 'లాగిన్ అవసరం' : 'Login required',
          lang === 'te' ? 'ఆర్డర్ చేయడానికి దయచేసి లాగిన్ అవ్వండి.' : 'Please log in to place an order.',
          'warning',
        )
        return
      }

      const deliveryAddress = [address.street, address.city, address.state, address.zipCode]
        .map((part) => part.trim())
        .filter(Boolean)
        .join(', ')

      const cartItems = Array.isArray(items) ? items : []

      const saveLocalOrder = () => {
        const buyer: Buyer = {
          id: buyerId,
          email: user?.email || '',
          name: user?.name || 'Buyer',
          role: 'BUYER',
          avatar: user?.avatar,
          phone: user?.phone,
          address: user?.address,
          createdAt: user?.createdAt ? new Date(user.createdAt) : new Date(),
          updatedAt: new Date(),
          shippingAddresses: [],
          wishlist: [],
        }
        addLocalOrder({
          buyerId: buyerId,
          buyer,
          items: cartItems.map((item) => ({
            id: `${item.id}-${item.product.id}`,
            productId: item.product.id,
            product: item.product,
            quantity: item.quantity,
            price: item.product.price,
            farmerId: item.farmerId || item.product.farmerId || '',
          })),
          status: 'PENDING',
          totalAmount: total,
          shippingAddress: {
            id: `addr-${Date.now()}`,
            label: 'Delivery',
            street: deliveryAddress,
            city: address.city.trim(),
            state: address.state.trim(),
            zipCode: address.zipCode.trim(),
            country: 'India',
            isDefault: true,
          },
        })
      }

      if (isValidUuid(buyerId)) {
        const rows = cartItems.map((item) => {
          const rawCropId = item.product.id
          const rawFarmerId = item.farmerId || item.product.farmerId
          return {
            crop_id: isValidUuid(rawCropId) ? rawCropId : null,
            buyer_id: buyerId,
            farmer_id: isValidUuid(rawFarmerId) ? rawFarmerId : null,
            quantity: item.quantity,
            total_price: item.product.price * item.quantity,
            status: 'pending' as const,
            delivery_address: deliveryAddress,
          }
        })
        try {
          await createOrders(rows)
        } catch (err) {
          // Supabase insert failed (for example RLS without an active session).
          // Keep the order in the local store so the buyer is not blocked.
          console.error('Supabase order insert failed; saving locally:', err)
          saveLocalOrder()
        }
      } else {
        // Local/demo user ID is not a UUID. Save the order in the local store.
        saveLocalOrder()
      }

      clearCart()
      router.push('/buyer/orders?success=true')
    } catch (err) {
      console.error('Order placement error:', err)
      notify(
        lang === 'te' ? 'ఆర్డర్ విఫలమైంది' : 'Order failed',
        err instanceof Error ? err.message : 'Could not place order',
        'error',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  if ((Array.isArray(items) ? items.length : 0) === 0) {
    router.push('/buyer/cart')
    return null
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold">Checkout</h1>

      {/* Progress Steps */}
      <div className="flex items-center justify-center">
        {(Array.isArray(steps) ? steps : []).map((s, index) => (            <div key={s.number} className="flex items-center">
            <div className={`flex items-center justify-center w-10 h-10 rounded-full ${step >= s.number ? 'bg-farmer-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
              {step > s.number ? (
                <CheckCircle className="h-5 w-5" />
              ) : (
                <s.icon className="h-5 w-5" />
              )}
            </div>
            <span className={`ml-2 text-sm font-medium ${step >= s.number ? 'text-farmer-600' : 'text-gray-500'}`}>
              {s.label}
            </span>
            {index < (Array.isArray(steps) ? steps.length : 0) - 1 && (
              <div className={`w-12 h-0.5 ${step > s.number ? 'bg-farmer-600' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {/* Step 1: Shipping */}
          {step === 1 && (
            <Card>
              <CardHeader>
                <CardTitle>Shipping Address</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="street">Street Address</Label>
                  <Input
                    id="street"
                    placeholder="123 Main St"
                    value={address.street}
                    onChange={(e) => setAddress({...address, street: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      placeholder="New York"
                      value={address.city}
                      onChange={(e) => setAddress({...address, city: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      placeholder="NY"
                      value={address.state}
                      onChange={(e) => setAddress({...address, state: e.target.value})}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zip">ZIP Code</Label>
                  <Input
                    id="zip"
                    placeholder="10001"
                    value={address.zipCode}
                    onChange={(e) => setAddress({...address, zipCode: e.target.value})}
                  />
                </div>
                <Button onClick={() => setStep(2)} className="w-full">
                  Continue to Payment
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Payment */}
          {step === 2 && (
            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as 'ONLINE' | 'COD')}>
                  <div className="flex items-center space-x-2 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <RadioGroupItem value="ONLINE" id="online" />
                    <Label htmlFor="online" className="flex-1 cursor-pointer">
                      <div className="font-medium">Online Payment</div>
                      <div className="text-sm text-muted-foreground">Credit/Debit Card</div>
                    </Label>
                    <CreditCard className="h-6 w-6 text-gray-400" />
                  </div>
                  <div className="flex items-center space-x-2 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <RadioGroupItem value="COD" id="cod" />
                    <Label htmlFor="cod" className="flex-1 cursor-pointer">
                      <div className="font-medium">Cash on Delivery</div>
                      <div className="text-sm text-muted-foreground">Pay when you receive</div>
                    </Label>
                    <Truck className="h-6 w-6 text-gray-400" />
                  </div>
                </RadioGroup>
                <div className="flex gap-4">
                  <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                    Back
                  </Button>
                  <Button onClick={() => setStep(3)} className="flex-1">
                    Review Order
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Confirm */}
          {step === 3 && (
            <Card>
              <CardHeader>
                <CardTitle>Order Confirmation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Shipping Address</h4>
                  <p className="text-sm text-muted-foreground">
                    {address.street}<br />
                    {address.city}, {address.state} {address.zipCode}
                  </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Payment Method</h4>
                  <p className="text-sm text-muted-foreground">
                    {paymentMethod === 'ONLINE' ? 'Credit/Debit Card' : 'Cash on Delivery'}
                  </p>
                </div>
                <div className="flex gap-4">
                  <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
                    Back
                  </Button>
                  <Button 
                    onClick={handlePlaceOrder} 
                    className="flex-1 bg-farmer-600 hover:bg-farmer-700"
                    disabled={isProcessing}
                  >
                    {isProcessing ? 'Processing...' : 'Place Order'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Order Summary */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(Array.isArray(items) ? items : []).map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.product.name} x{item.quantity}</span>
                  <span>{formatCurrency(item.product.price * item.quantity)}</span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{shipping === 0 ? 'Free' : formatCurrency(shipping)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="text-farmer-600">{formatCurrency(total)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
