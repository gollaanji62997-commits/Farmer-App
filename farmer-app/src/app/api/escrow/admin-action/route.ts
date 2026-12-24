import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

type AdminActionRequest = {
  orderId?: string
  action?: 'release' | 'refund'
  adminId?: string
}

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function POST(req: NextRequest) {
  let body: AdminActionRequest
  try {
    body = (await req.json()) as AdminActionRequest
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 })
  }

  const orderId = (body?.orderId || '').trim()
  const action = body?.action

  if (!orderId) {
    return NextResponse.json({ success: false, error: 'Order ID is required.' }, { status: 400 })
  }
  if (action !== 'release' && action !== 'refund') {
    return NextResponse.json({ success: false, error: 'Action must be release or refund.' }, { status: 400 })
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
    .select('id, buyer_id, farmer_id')
    .eq('id', orderId)
    .maybeSingle()

  if (orderError || !order) {
    return NextResponse.json({ success: false, error: 'Order not found.' }, { status: 404 })
  }

  if (action === 'release') {
    await supabase
      .from('orders')
      .update({
        status: 'delivered',
        payment_status: 'released_to_farmer',
        escrow_released_at: new Date().toISOString(),
      })
      .eq('id', orderId)
    await supabase.from('order_otps').update({ verified: true }).eq('order_id', orderId)
  } else {
    await supabase
      .from('orders')
      .update({
        status: 'cancelled',
        payment_status: 'refunded',
      })
      .eq('id', orderId)
  }

  // Notifications
  try {
    const notifications: Record<string, unknown>[] = []
    if (order.buyer_id) {
      notifications.push({
        user_id: order.buyer_id,
        role: 'buyer',
        title: action === 'refund' ? 'Refund Issued' : 'Escrow Released',
        message:
          action === 'refund'
            ? `Order ${orderId} refunded to buyer.`
            : `Order ${orderId} released to farmer.`,
        order_id: orderId,
        is_read: false,
      })
    }
    if (order.farmer_id) {
      notifications.push({
        user_id: order.farmer_id,
        role: 'farmer',
        title: action === 'refund' ? 'Order Refunded' : 'Payment Released',
        message:
          action === 'refund'
            ? `Order ${orderId} refunded to buyer.`
            : `Escrow released for order ${orderId}.`,
        order_id: orderId,
        is_read: false,
      })
    }
    if (notifications.length > 0) await supabase.from('notifications').insert(notifications)
  } catch (e) {
    console.error('notification insert error:', e)
  }

  return NextResponse.json({ success: true, action })
}