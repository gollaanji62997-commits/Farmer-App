import { NextRequest, NextResponse } from 'next/server'

const TEST_MODE_MESSAGE = 'Test Mode / Keys not configured'

function getKeys() {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  return { keyId, keySecret }
}

export async function POST(request: NextRequest) {
  try {
    const { keyId, keySecret } = getKeys()
    if (!keyId || !keySecret) {
      return NextResponse.json(
        { success: false, testMode: true, code: 'KEYS_NOT_CONFIGURED', message: TEST_MODE_MESSAGE },
        { status: 503 },
      )
    }

    const body = await request.json().catch(() => null)
    const amount = Number(body?.amount)
    const receipt =
      typeof body?.receipt === 'string' && body.receipt.trim()
        ? body.receipt.trim().slice(0, 40)
        : `order_${Date.now()}`

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, code: 'INVALID_AMOUNT', message: 'Invalid amount' },
        { status: 400 },
      )
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64')

    const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: Math.round(amount * 100),
        currency: 'INR',
        receipt,
      }),
      cache: 'no-store',
    })

    const order = await razorpayResponse.json().catch(() => null)
    if (!razorpayResponse.ok || !order?.id) {
      return NextResponse.json(
        {
          success: false,
          code: 'ORDER_FAILED',
          message: order?.error?.description || 'Failed to create Razorpay order',
        },
        { status: 502 },
      )
    }

    return NextResponse.json({
      success: true,
      keyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency || 'INR',
      order,
    })
  } catch (error) {
    console.error('razorpay/order error:', error)
    return NextResponse.json(
      { success: false, code: 'ORDER_FAILED', message: 'Failed to create Razorpay order' },
      { status: 500 },
    )
  }
}
