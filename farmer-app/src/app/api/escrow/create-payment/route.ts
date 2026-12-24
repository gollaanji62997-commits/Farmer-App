import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import crypto from 'crypto'

type CreatePaymentRequest = {
  orderId?: string
  buyerId?: string
  upiRefId?: string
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

function generateOtp(): string {
  return String(crypto.randomInt(100000, 1000000))
}

export async function POST(req: NextRequest) {
  let body: CreatePaymentRequest
  try {
    body = (await req.json()) as CreatePaymentRequest
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 })
  }

  const orderId = (body?.orderId || '').trim()
  if (!orderId) {
    return NextResponse.json({ success: false, error: 'Order ID is required.' }, { status: 400 })
  }

  const supabase = serviceClient()
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: 'Server is not configured. Missing Supabase service role key.' },
      { status: 500 },
    )
  }

  // Read the order to confirm it exists and capture total_price.
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select('id, buyer_id, total_price, total_amount')
    .eq('id', orderId)
    .maybeSingle()

  if (orderError || !order) {
    return NextResponse.json({ success: false, error: 'Order not found.' }, { status: 404 })
  }

  if (body.buyerId && order.buyer_id && String(order.buyer_id) !== String(body.buyerId)) {
    return NextResponse.json({ success: false, error: 'Not authorized for this order.' }, { status: 403 })
  }

  const total = Number(order.total_price ?? order.total_amount ?? 0)

  const upiRefId = (body.upiRefId || '').trim() || `UPI-${Date.now()}`

  const otp = generateOtp()
  const otpHash = hashOtp(otp)

  // Store the hashed OTP (upsert in case of retry).
  const { error: otpError } = await supabase
    .from('order_otps')
    .upsert(
      { order_id: orderId, otp_hash: otpHash, attempts: 0, verified: false, created_at: new Date().toISOString() },
      { onConflict: 'order_id' },
    )

  if (otpError) {
    return NextResponse.json({ success: false, error: 'Could not store OTP.' }, { status: 500 })
  }

  const { error: updateError } = await supabase
    .from('orders')
    .update({
      payment_status: 'escrow_held',
      upi_ref_id: upiRefId,
      escrow_amount: total,
    })
    .eq('id', orderId)

  if (updateError) {
    return NextResponse.json({ success: false, error: 'Could not update order escrow status.' }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    orderId,
    otp,
    upiRefId,
    escrowAmount: total,
  })
}