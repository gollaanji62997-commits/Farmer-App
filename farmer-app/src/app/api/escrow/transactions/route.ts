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

export async function GET(_req: NextRequest) {
  const supabase = serviceClient()
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: 'Server is not configured. Missing Supabase service role key.' },
      { status: 500 },
    )
  }

  const { data: orders, error: ordersError } = await supabase
    .from('orders')
    .select('id, buyer_id, farmer_id, upi_ref_id, escrow_amount, payment_status, total_price, status, created_at')
    .order('created_at', { ascending: false })

  if (ordersError) {
    return NextResponse.json({ success: false, error: ordersError.message }, { status: 500 })
  }

  const orderIds = (orders ?? []).map((o: any) => o.id)
  let otpMap: Record<string, { attempts: number; verified: boolean }> = {}
  if (orderIds.length > 0) {
    const { data: otps } = await supabase
      .from('order_otps')
      .select('order_id, attempts, verified')
      .in('order_id', orderIds)
    for (const row of otps ?? []) {
      otpMap[String(row.order_id)] = { attempts: Number(row.attempts ?? 0), verified: Boolean(row.verified) }
    }
  }

  const list = (orders ?? []).map((o: any) => ({
    order_id: o.id,
    buyer_id: o.buyer_id,
    farmer_id: o.farmer_id,
    upi_ref_id: o.upi_ref_id,
    escrow_amount: Number(o.escrow_amount ?? o.total_price ?? 0),
    payment_status: o.payment_status ?? 'pending_payment',
    otp_attempts: otpMap[String(o.id)]?.attempts ?? 0,
    otp_verified: otpMap[String(o.id)]?.verified ?? false,
    created_at: o.created_at,
  }))

  return NextResponse.json({ success: true, transactions: list })
}