import { NextRequest, NextResponse } from 'next/server'
import { createHmac } from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const secret = process.env.RAZORPAY_KEY_SECRET
    if (!secret) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })
    }

    const body = await request.json()
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing verification params' }, { status: 400 })
    }

    const payload = `${razorpay_order_id}|${razorpay_payment_id}`
    const generatedSignature = createHmac('sha256', secret)
      .update(payload)
      .digest('hex')

    const isValid = generatedSignature === razorpay_signature

    return NextResponse.json({ success: isValid })
  } catch (error) {
    console.error('verify error:', error)
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
  }
}
