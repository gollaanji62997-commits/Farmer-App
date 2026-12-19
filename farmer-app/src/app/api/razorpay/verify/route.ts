import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'

const TEST_MODE_MESSAGE = 'Test Mode / Keys not configured'

export async function POST(request: NextRequest) {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET
    if (!keySecret) {
      return NextResponse.json(
        { success: false, testMode: true, code: 'KEYS_NOT_CONFIGURED', message: TEST_MODE_MESSAGE },
        { status: 503 },
      )
    }

    const body = await request.json().catch(() => null)
    const razorpay_order_id = body?.razorpay_order_id
    const razorpay_payment_id = body?.razorpay_payment_id
    const razorpay_signature = body?.razorpay_signature

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        { success: false, code: 'MISSING_PARAMS', message: 'Missing verification parameters' },
        { status: 400 },
      )
    }

    const payload = `${razorpay_order_id}|${razorpay_payment_id}`
    const generatedSignature = createHmac('sha256', keySecret).update(payload).digest('hex')

    let isValid = false
    try {
      const a = Buffer.from(generatedSignature, 'utf8')
      const b = Buffer.from(String(razorpay_signature), 'utf8')
      isValid = a.length === b.length && timingSafeEqual(a, b)
    } catch {
      isValid = false
    }

    if (!isValid) {
      return NextResponse.json(
        { success: false, code: 'INVALID_SIGNATURE', message: 'Payment signature verification failed' },
        { status: 400 },
      )
    }

    return NextResponse.json({ success: true, verified: true })
  } catch (error) {
    console.error('razorpay/verify error:', error)
    return NextResponse.json(
      { success: false, code: 'VERIFY_FAILED', message: 'Payment verification failed' },
      { status: 500 },
    )
  }
}
