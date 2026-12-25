import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

type VerifyOrderOtpRequest = {
  orderId?: string
  otp?: string
  farmerId?: string
}

export async function POST(req: NextRequest) {
  let body: VerifyOrderOtpRequest
  try {
    body = (await req.json()) as VerifyOrderOtpRequest
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 })
  }

  const orderId = (body?.orderId || '').trim()
  const otp = (body?.otp || '').trim()

  if (!orderId) {
    return NextResponse.json({ success: false, error: 'Order ID is required.' }, { status: 400 })
  }
  if (!/^\d{4}$/.test(otp)) {
    return NextResponse.json(
      { success: false, error: 'తప్పు OTP — దయచేసి బయ్యర్ మెయిల్‌లో వచ్చిన 4-అంకెల OTP ను మళ్ళీ చెక్ చేయండి.' },
      { status: 400 },
    )
  }

  const supabase = serviceClient()
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: 'Server is not configured. Missing Supabase service role key.' },
      { status: 500 },
    )
  }

  const { data: order, error: fetchError } = await supabase
    .from('orders')
    .select('id, buyer_id, farmer_id, delivery_otp, payment_status, total_price, total_amount')
    .eq('id', orderId)
    .maybeSingle()

  if (fetchError || !order) {
    return NextResponse.json({ success: false, error: 'Order not found.' }, { status: 404 })
  }

  if (body.farmerId && order.farmer_id && String(order.farmer_id) !== String(body.farmerId)) {
    return NextResponse.json({ success: false, error: 'Not authorized for this order.' }, { status: 403 })
  }

  const storedOtp = String(order.delivery_otp ?? '').trim()
  if (!storedOtp || storedOtp !== otp) {
    return NextResponse.json(
      { success: false, error: 'తప్పు OTP — దయచేసి బయ్యర్ మెయిల్‌లో వచ్చిన 4-అంకెల OTP ను మళ్ళీ చెక్ చేయండి.' },
      { status: 400 },
    )
  }

  const total = Number(order.total_price ?? order.total_amount ?? 0)

  const { error: updateError } = await supabase
    .from('orders')
    .update({
      status: 'delivered',
      payment_status: 'released_to_farmer',
      escrow_released_at: new Date().toISOString(),
    })
    .eq('id', orderId)

  if (updateError) {
    return NextResponse.json(
      { success: false, error: updateError.message || 'Could not update order.' },
      { status: 500 },
    )
  }

  // Notifications
  try {
    await supabase.from('notifications').insert([
      {
        user_id: order.buyer_id,
        role: 'buyer',
        title: 'Delivery Verified',
        message: `Order ${orderId} delivered. Funds released to farmer.`,
        order_id: orderId,
        is_read: false,
      },
      {
        user_id: order.farmer_id,
        role: 'farmer',
        title: 'Payment Released',
        message: `Escrow released for order ${orderId}.`,
        order_id: orderId,
        is_read: false,
      },
    ])
  } catch (e) {
    console.error('notification insert error:', e)
  }

  return NextResponse.json({ success: true })
}
