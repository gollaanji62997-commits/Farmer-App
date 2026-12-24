import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import crypto from 'crypto'

type VerifyEscrowOtpRequest = {
  orderId?: string
  otp?: string
  farmerId?: string
}

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex')
}

export async function POST(req: NextRequest) {
  let body: VerifyEscrowOtpRequest
  try {
    body = (await req.json()) as VerifyEscrowOtpRequest
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 })
  }

  const orderId = (body?.orderId || '').trim()
  const otp = (body?.otp || '').trim()

  if (!orderId) {
    return NextResponse.json({ success: false, error: 'Order ID is required.' }, { status: 400 })
  }
  if (!/^\d{6}$/.test(otp)) {
    return NextResponse.json({ success: false, error: 'Enter the 6-digit delivery OTP.' }, { status: 400 })
  }

  const supabase = serviceClient()
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: 'Server is not configured. Missing Supabase service role key.' },
      { status: 500 },
    )
  }

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select('id, buyer_id, farmer_id, total_price')
    .eq('id', orderId)
    .maybeSingle()

  if (orderError || !order) {
    return NextResponse.json({ success: false, error: 'Order not found.' }, { status: 404 })
  }

  if (body.farmerId && order.farmer_id && String(order.farmer_id) !== String(body.farmerId)) {
    return NextResponse.json({ success: false, error: 'Not authorized for this order.' }, { status: 403 })
  }

  const { data: otpRow, error: otpFetchError } = await supabase
    .from('order_otps')
    .select('otp_hash, attempts, verified')
    .eq('order_id', orderId)
    .maybeSingle()

  if (otpFetchError || !otpRow) {
    return NextResponse.json({ success: false, error: 'OTP not found for this order.' }, { status: 404 })
  }

  if (otpRow.verified) {
    return NextResponse.json({ success: false, error: 'OTP already verified.' }, { status: 400 })
  }

  const attempts = Number(otpRow.attempts ?? 0)
  if (attempts >= 5) {
    return NextResponse.json(
      { success: false, error: '5 ప్రయత్నాలు విఫలమయ్యాయి. మళ్లీ ప్రయత్నించలేరు.' },
      { status: 429 },
    )
  }

  const hash = hashOtp(otp)
  if (hash !== otpRow.otp_hash) {
    const newAttempts = attempts + 1
    await supabase.from('order_otps').update({ attempts: newAttempts }).eq('order_id', orderId)
    if (newAttempts >= 5) {
      return NextResponse.json(
        { success: false, error: '5 ప్రయత్నాలు విఫలమయ్యాయి. మళ్లీ ప్రయత్నించలేరు.' },
        { status: 429 },
      )
    }
    return NextResponse.json({ success: false, error: 'OTP తప్పు. మళ్లీ ప్రయత్నించండి.' }, { status: 400 })
  }

  // Success: mark verified, release escrow.
  await supabase.from('order_otps').update({ verified: true }).eq('order_id', orderId)

  await supabase
    .from('orders')
    .update({
      status: 'delivered',
      payment_status: 'released_to_farmer',
      escrow_released_at: new Date().toISOString(),
    })
    .eq('id', orderId)

  // Notifications for both buyer and farmer.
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