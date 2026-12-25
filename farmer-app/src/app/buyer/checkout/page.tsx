'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCartStore } from '@/stores/cart-store'
import { useI18nStore } from '@/stores/i18n-store'
import { useAuthStore } from '@/stores/auth-store'
import { supabase } from '@/lib/supabase'
import { type NewOrderRow } from '@/lib/orders'
import { notify } from '@/lib/notify'
import { notifyNewOrder } from '@/lib/notifications'
import { createAppNotification } from '@/lib/notifications-center'
import { logger } from '@/lib/logger'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { CheckCircle, CreditCard, Truck, MapPin } from 'lucide-react'
import { formatCurrency, isValidUuid, isValidSupabaseId } from '@/lib/utils'

type RazorpaySuccessResponse = {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

type RazorpayOptions = {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>
  modal?: { ondismiss?: () => void }
  prefill?: { name?: string; email?: string; contact?: string }
  theme?: { color?: string }
}

type RazorpayInstance = { open: () => void }
type RazorpayConstructor = new (options: RazorpayOptions) => RazorpayInstance

type RazorpayWindow = Window & { Razorpay?: RazorpayConstructor }

function getRazorpayCtor(): RazorpayConstructor | undefined {
  if (typeof window === 'undefined') return undefined
  return (window as RazorpayWindow).Razorpay
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false)
      return
    }
    if (getRazorpayCtor()) {
      resolve(true)
      return
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-razorpay-checkout]')
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(getRazorpayCtor())))
      existing.addEventListener('error', () => resolve(false))
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.dataset.razorpayCheckout = 'true'
    script.onload = () => resolve(Boolean(getRazorpayCtor()))
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

type PreparedOrder = {
  rows: NewOrderRow[]
  buyerId: string
  email?: string
  name?: string
}

export default function CheckoutPage() {
  const router = useRouter()
  const { items, getTotalAmount, clearCart } = useCartStore()
  const lang = useI18nStore((s) => s.lang)
  const authUser = useAuthStore((s) => s.user)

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

  const prepareOrder = async (): Promise<PreparedOrder | null> => {
    let buyerId = authUser?.id
    if (!buyerId) {
      try {
        const raw = localStorage.getItem('ff_user')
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
      notify(
        lang === 'te' ? 'లాగిన్ అవసరం' : 'Login required',
        lang === 'te' ? 'ఆర్డర్ చేయడానికి దయచేసి లాగిన్ అవ్వండి.' : 'Please log in to place an order.',
        'warning',
      )
      return null
    }

    const deliveryAddress = [address.street, address.city, address.state, address.zipCode]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(', ')
    if (!deliveryAddress) {
      notify(
        lang === 'te' ? 'చిరునామా అవసరం' : 'Address required',
        lang === 'te' ? 'దయచేసి డెలివరీ చిరునామా నింపండి.' : 'Please enter a delivery address.',
        'warning',
      )
      setStep(1)
      return null
    }

    const cartItems = Array.isArray(items) ? items : []
    if (cartItems.length === 0) {
      notify(
        lang === 'te' ? 'కార్ట్ ఖాళీగా ఉంది' : 'Cart is empty',
        lang === 'te' ? 'దయచేసి మొదట కార్ట్‌కు వస్తువులు జోడించండి.' : 'Please add items to your cart first.',
        'warning',
      )
      router.push('/buyer/cart')
      return null
    }

    const rows = await Promise.all(cartItems.map(async (item: any) => {
      console.log("Cart item:", item)
      let rawCropId = item.product_id || item.crop_id || item.lot_id || item.id || item.product?.id
      let rawFarmerId = item.farmerId || item.product?.farmerId || item.farmer_id
      const cropName = item.product?.name || item.crop_name || item.name || 'Crop'

      // If the cart item is missing a usable Supabase ID, look it up in the
      // crops / harvest_lots tables by crop name right before inserting.
      if (!isValidSupabaseId(rawCropId) || !isValidSupabaseId(rawFarmerId)) {
        try {
          const { data } = await supabase
            .from('crops')
            .select('id, farmer_id')
            .ilike('crop_name', cropName)
            .limit(1)
          const found = Array.isArray(data) ? data[0] : null
          if (found?.id) rawCropId = String(found.id)
          if (found?.farmer_id && !isValidSupabaseId(rawFarmerId)) rawFarmerId = String(found.farmer_id)
        } catch {
          // ignore lookup errors and fall through
        }
      }
      if (!isValidSupabaseId(rawCropId) || !isValidSupabaseId(rawFarmerId)) {
        try {
          const { data } = await supabase
            .from('harvest_lots')
            .select('id, farmer_id')
            .ilike('crop_name', cropName)
            .limit(1)
          const found = Array.isArray(data) ? data[0] : null
          if (found?.id) rawCropId = String(found.id)
          if (found?.farmer_id && !isValidSupabaseId(rawFarmerId)) rawFarmerId = String(found.farmer_id)
        } catch {
          // ignore lookup errors and fall through
        }
      }

      if (!rawCropId) rawCropId = String(item.product_id || item.crop_id || item.lot_id || item.id || '')
      if (!rawFarmerId) rawFarmerId = String(item.farmerId || item.farmer_id || '')

      let ffUser: any = null
      try { ffUser = JSON.parse(localStorage.getItem('ff_user') || '{}') } catch { ffUser = {} }
      const userMeta = (ffUser || {}) as { full_name?: string; name?: string; phone?: string }
      const buyerName = userMeta.full_name || userMeta.name || authUser?.name || ffUser?.name || 'Buyer'
      const buyerEmail = authUser?.email || ffUser?.email || undefined
      const buyerPhone = userMeta.phone || authUser?.phone || ffUser?.phone || undefined
      return {
        crop_id: rawCropId,
        buyer_id: buyerId,
        farmer_id: rawFarmerId,
        quantity: item.quantity,
        total_price: (item.product?.price || 0) * item.quantity,
        status: 'pending',
        delivery_address: deliveryAddress,
        crop_name: item.product?.name || item.crop_name || 'Crop',
        farmer_name: item.product?.farmer?.name || item.farmer_name || 'Farmer',
        buyer_name: buyerName,
        buyer_phone: buyerPhone || undefined,
        farmer_phone: item.product?.farmer?.phone || item.farmer_phone || undefined,
        village: address.city || undefined,
        payment_mode: paymentMethod === 'ONLINE' ? 'ONLINE' : 'COD',
      }
    }))

    let fallbackName: string | undefined
    try {
      fallbackName = JSON.parse(localStorage.getItem('ff_user') || '{}')?.name
    } catch {
      fallbackName = undefined
    }
    return {
      rows,
      buyerId,
      email: authUser?.email || (typeof window !== 'undefined' ? (JSON.parse(localStorage.getItem('ff_user') || '{}')?.email as string | undefined) : undefined) || undefined,
      name: authUser?.name || fallbackName || undefined,
    }
  }

  const finishOrder = async (prepared: PreparedOrder, successTitle?: string, paymentStatus?: string) => {
    const rows = prepared.rows.map((r) => ({
      ...r,
      payment_status: paymentStatus ?? r.payment_status,
      status: paymentStatus === 'paid' ? 'confirmed' : r.status,
    }))
    const { data: { session: s1 } } = await supabase.auth.getSession()
    const res = await fetch('/api/orders/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(s1?.access_token ? { Authorization: `Bearer ${s1.access_token}` } : {}) },
      body: JSON.stringify({
        buyerId: prepared.buyerId,
        buyerEmail: prepared.email,
        buyerName: prepared.name,
        rows,
      }),
    })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || 'Could not place order')
    }
    const inserted = Array.isArray(data?.orders) ? data.orders : []
    inserted.forEach((row: any, i: number) => {
      const src = rows[i]
      if (src?.farmer_id) {
        void createAppNotification({
          user_id: src.farmer_id,
          role: 'farmer',
          title: 'New Order Received',
          message: `${src.crop_name || 'Fresh Produce'} x ${src.quantity} kg`,
          order_id: row?.id ? String(row.id) : undefined,
        }).catch(() => {})
      }
    })
    clearCart()
    notifyNewOrder({
      buyerId: prepared.buyerId,
      itemCount: prepared.rows.length,
      totalAmount: total,
      lang,
    })
    if (successTitle) {
      notify(
        successTitle,
        lang === 'te' ? 'మీ ఆర్డర్ విజయవంతంగా ప్లేస్ అయింది.' : 'Your order was placed successfully.',
        'success',
      )
    }
    router.push('/buyer/orders?success=true')
  }

  const handlePlaceOrder = async () => {
    if (isProcessing) return
    setIsProcessing(true)
    try {
      const prepared = await prepareOrder()
      if (!prepared) return
      await finishOrder(prepared, undefined, 'pending')
    } catch (err) {
      logger.error('Order placement error', err)
      notify(
        lang === 'te' ? 'ఆర్డర్ విఫలమైంది' : 'Order failed',
        err instanceof Error ? err.message : 'Could not place order',
        'error',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  const handleRazorpayPayment = async () => {
    if (isProcessing) return
    setIsProcessing(true)
    let checkoutOpened = false
    try {
      const prepared = await prepareOrder()
      if (!prepared) return

      const orderRes = await fetch('/api/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(total.toFixed(2)),
          receipt: `ff_${Date.now()}`,
        }),
      })
      const orderData = await orderRes.json().catch(() => null)

      if (!orderRes.ok || !orderData?.success) {
        if (orderData?.code === 'KEYS_NOT_CONFIGURED' || orderRes.status === 503) {
          notify(
            'Test Mode / Keys not configured',
            lang === 'te'
              ? 'రేజర్‌పే కీలు సెట్ చేయలేదు. ఆర్డర్ ఆన్‌లైన్ చెల్లింపు లేకుండా ప్లేస్ అవుతుంది.'
              : 'Razorpay keys are not set. Placing the order without online payment.',
            'warning',
          )
          await finishOrder(prepared, undefined, 'pending')
          return
        }
        throw new Error(orderData?.message || 'Could not start Razorpay payment')
      }

      const scriptLoaded = await loadRazorpayScript()
      const RazorpayCheckout = getRazorpayCtor()
      if (!scriptLoaded || !RazorpayCheckout) {
        throw new Error('Could not load Razorpay checkout. Check your internet connection and try again.')
      }

      checkoutOpened = true
      const razorpay = new RazorpayCheckout({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'FreshFarm',
        description: 'Order payment',
        order_id: orderData.orderId,
        prefill: {
          name: prepared.name,
          email: prepared.email,
        },
        theme: { color: '#15803d' },
        handler: async (response) => {
          try {
            const verifyRes = await fetch('/api/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            })
            const verifyData = await verifyRes.json().catch(() => null)
            if (!verifyRes.ok || !verifyData?.success) {
              throw new Error(verifyData?.message || 'Payment verification failed')
            }
            await finishOrder(prepared, lang === 'te' ? 'చెల్లింపు విజయవంతం' : 'Payment successful', 'paid')
          } catch (err) {
            logger.error('Razorpay verification error', err)
            notify(
              lang === 'te' ? 'చెల్లింపు విఫలమైంది' : 'Payment failed',
              err instanceof Error ? err.message : 'Could not verify payment',
              'error',
            )
          } finally {
            setIsProcessing(false)
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false)
            notify(
              lang === 'te' ? 'చెల్లింపు రద్దు చేయబడింది' : 'Payment cancelled',
              lang === 'te'
                ? 'మీరు చెల్లింపును రద్దు చేశారు. ఆర్డర్ ప్లేస్ కాలేదు.'
                : 'You closed the payment window. The order was not placed.',
              'warning',
            )
          },
        },
      })
      razorpay.open()
    } catch (err) {
      logger.error('Razorpay payment error', err)
      notify(
        lang === 'te' ? 'చెల్లింపు విఫలమైంది' : 'Payment failed',
        err instanceof Error ? err.message : 'Could not start Razorpay payment',
        'error',
      )
    } finally {
      if (!checkoutOpened) setIsProcessing(false)
    }
  }

  const handleEscrowPayment = async () => {
    if (isProcessing) return
    setIsProcessing(true)
    try {
      const prepared = await prepareOrder()
      if (!prepared) return
      const rows = prepared.rows.map((r) => ({
        ...r,
        status: 'pending',
        payment_status: 'pending_payment',
      }))
      const { data: { session: s2 } } = await supabase.auth.getSession()
      const createRes = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(s2?.access_token ? { Authorization: `Bearer ${s2.access_token}` } : {}) },
        body: JSON.stringify({
          buyerId: prepared.buyerId,
          buyerEmail: prepared.email,
          buyerName: prepared.name,
          rows,
        }),
      })
      const createData = await createRes.json().catch(() => null)
      if (!createRes.ok || !createData?.success) {
        throw new Error(createData?.error || 'Could not place order')
      }
      const inserted = Array.isArray(createData?.orders) ? createData.orders : []
      const otpMap = (() => {
        try {
          return JSON.parse(localStorage.getItem('ff_order_otps') || '{}')
        } catch {
          return {}
        }
      })()
      inserted.forEach((row: any) => {
        if (row?.id && row?.delivery_otp) otpMap[String(row.id)] = String(row.delivery_otp)
      })
      for (const row of inserted) {
        try {
          await fetch('/api/escrow/create-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: row.id,
              buyerId: prepared.buyerId,
              upiRefId: `UPI-${Date.now()}`,
            }),
          })
        } catch (e) {
          console.error('create-payment error:', e)
        }
      }
      inserted.forEach((r: any, i: number) => {
        const src = rows[i]
        if (src?.farmer_id) {
          void import('@/lib/notifications-center').then(({ createAppNotification }) => {
            createAppNotification({
              user_id: src.farmer_id,
              role: 'farmer',
              title: 'New Order Received',
              message: `${src.crop_name || 'Fresh Produce'} x ${src.quantity} kg`,
              order_id: r?.id ? String(r.id) : undefined,
            }).catch(() => {})
          })
        }
      })
      try {
        localStorage.setItem('ff_order_otps', JSON.stringify(otpMap))
      } catch {
        // ignore
      }
      clearCart()
      notify(
        lang === 'te' ? 'UPI Escrow ఆర్డర్ ప్లేస్ అయ్యింది' : 'UPI Escrow order placed',
        lang === 'te' ? 'మీ ఆర్డర్ విజయవంతంగా ప్లేస్ అయ్యింది.' : 'Your order was placed successfully.',
        'success',
      )
      router.push('/buyer/orders?success=true')
    } catch (err) {
      console.error('Escrow payment error:', err)
      notify(
        lang === 'te' ? 'Escrow చెల్లింపు విఫలమైంది' : 'Escrow payment failed',
        err instanceof Error ? err.message : 'Could not place escrow order',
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
                      <div className="font-medium">Pay Online (Razorpay UPI/Card)</div>
                      <div className="text-sm text-muted-foreground">UPI / Credit / Debit Card via Razorpay</div>
                    </Label>
                    <CreditCard className="h-6 w-6 text-gray-400" />
                  </div>
                  <div className="flex items-center space-x-2 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <RadioGroupItem value="COD" id="cod" />
                    <Label htmlFor="cod" className="flex-1 cursor-pointer">
                      <div className="font-medium">Direct Cash on Delivery</div>
                      <div className="text-sm text-muted-foreground">Pay when you receive</div>
                    </Label>
                    <Truck className="h-6 w-6 text-gray-400" />
                  </div>
                </RadioGroup>
                {paymentMethod === 'ONLINE' && (
                  <Button
                    type="button"
                    onClick={handleRazorpayPayment}
                    disabled={isProcessing}
                    className="w-full bg-farmer-600 hover:bg-farmer-700 text-white"
                  >
                    <CreditCard className="h-4 w-4 mr-2" />
                    {isProcessing ? 'Processing...' : 'Pay with Razorpay (UPI/Card)'}
                  </Button>
                )}
                <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 space-y-2">
                  <p className="text-sm font-medium text-indigo-900">
                    {lang === 'te' ? 'UPI Escrow ద్వారా చెల్లించండి' : 'Pay via UPI Escrow'}
                  </p>
                  <p className="text-xs text-indigo-700">
                    {lang === 'te' ? 'మీరు Delivery OTP ఇచ్చే వరకు డబ్బు సురక్షితంగా ఉంటుంది.' : 'Money stays safe until you share the Delivery OTP.'}
                  </p>
                  <Button
                    type="button"
                    onClick={handleEscrowPayment}
                    disabled={isProcessing}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    {isProcessing ? 'Processing...' : (lang === 'te' ? 'UPI Escrow ద్వారా చెల్లించండి' : 'Pay via UPI Escrow')}
                  </Button>
                </div>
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
                    {paymentMethod === 'ONLINE' ? 'UPI / Card via Razorpay' : 'Cash on Delivery'}
                  </p>
                </div>
                <div className="flex gap-4">
                  <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
                    Back
                  </Button>
                  {paymentMethod === 'ONLINE' ? (
                    <Button
                      onClick={handleRazorpayPayment}
                      className="flex-1 bg-farmer-600 hover:bg-farmer-700"
                      disabled={isProcessing}
                    >
                      <CreditCard className="h-4 w-4 mr-2" />
                      {isProcessing ? 'Processing...' : 'Pay with Razorpay (UPI/Card)'}
                    </Button>
                  ) : (
                    <Button
                      onClick={handlePlaceOrder}
                      className="flex-1 bg-farmer-600 hover:bg-farmer-700"
                      disabled={isProcessing}
                    >
                      {isProcessing ? 'Processing...' : 'Place Order'}
                    </Button>
                  )}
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
