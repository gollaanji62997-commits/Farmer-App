import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

type VerifyOrderOtpRequest = {
  orderId?: string
  otp?: string
}

const MAX_ATTEMPTS = 5

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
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
  if (!/^\d{4,6}$/.test(otp)) {
    return NextResponse.json({ success: false, error: 'Enter the delivery OTP.' }, { status: 400 })
  }

  const supabase = serviceClient()
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: 'Server is not configured. Missing Supabase service role key.' },
      { status: 500 },
    )
  }

  // Fetch the stored OTP record.
  const { data: record, error: fetchError } = await supabase
    .from('order_otps')
    .select('order_id, otp, attempts, verified_at')
    .eq('order_id', orderId)
    .maybeSingle()

  if (fetchError) {
    return NextResponse.json({ success: false, error: 'Could not read OTP record.' }, { status: 500 })
  }
  if (!record) {
    return NextResponse.json({ success: false, error: 'OTP not found for this order.' }, { status: 404 })
  }
  if (record.verified_at) {
    return NextResponse.json({ success: false, error: 'OTP already verified.' }, { status: 400 })
  }

  const attempts = Number(record.attempts ?? 0)
  if (attempts >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { success: false, error: '5 ప్రయత్నాలు విఫలమయ్యాయి. మళ్లీ ప్రయత్నించలేరు.' },
      { status: 429 },
    )
  }

  if (String(record.otp) !== otp) {
    const newAttempts = attempts + 1
    await supabase
      .from('order_otps')
      .update({ attempts: newAttempts })
      .eq('order_id', orderId)
    if (newAttempts >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { success: false, error: '5 ప్రయత్నాలు విఫలమయ్యాయి. మళ్లీ ప్రయత్నించలేరు.' },
        { status: 429 },
      )
    }
    return NextResponse.json(
      { success: false, error: 'OTP తప్పు. మళ్లీ ప్రయత్నించండి.' },
      { status: 400 },
    )
  }

  // Success: mark verified and deliver the order.
  await supabase
    .from('order_otps')
    .update({ verified_at: new Date().toISOString() })
    .eq('order_id', orderId)

  await supabase
    .from('orders')
    .update({ status: 'Delivered' })
    .eq('id', orderId)

  return NextResponse.json({ success: true })
}
