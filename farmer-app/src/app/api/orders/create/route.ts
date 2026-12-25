import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import crypto from 'crypto'

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function anonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

type IncomingRow = {
  crop_id?: string
  buyer_id?: string
  farmer_id?: string
  quantity?: number
  quantity_kg?: number
  total_price?: number
  total_amount?: number
  status?: string
  delivery_address?: string
  crop_name?: string
  buyer_name?: string
  buyer_email?: string
  buyer_phone?: string
  farmer_name?: string
  farmer_phone?: string
  village?: string
  payment_mode?: string
  payment_status?: string
  price_per_kg?: number
  phone?: string
}

type CreateBody = {
  buyerId?: string
  buyerEmail?: string
  buyerName?: string
  rows?: IncomingRow[]
  orders?: IncomingRow[]
}

async function sendResendEmail(params: {
  to: string
  orderCode: string
  cropName: string
  quantity: number
  totalAmount: number
  otp: string
}): Promise<{ emailSent: boolean; emailError?: string }> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    const msg = 'RESEND_API_KEY is not configured.'
    console.error('[resend] ' + msg)
    return { emailSent: false, emailError: msg }
  }

  const from = process.env.RESEND_FROM_EMAIL || 'FreshFarm <onboarding@resend.dev>'
  const subject = `FreshFarm Delivery OTP - ${params.orderCode}`
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:20px;">
      <h2 style="color:#15803d;">FreshFarm Delivery OTP</h2>
      <p>Order ID: <strong>${params.orderCode}</strong></p>
      <p>Crop: <strong>${params.cropName}</strong></p>
      <p>Quantity: <strong>${params.quantity} kg</strong></p>
      <p>Total Amount: <strong>₹${params.totalAmount}</strong></p>
      <p style="font-size:24px;font-weight:800;letter-spacing:4px;color:#15803d;">${params.otp}</p>
      <p><em>Share this OTP with the farmer ONLY after receiving your produce.</em></p>
    </div>
  `

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject,
        html,
      }),
    })
    const text = await res.text().catch(() => '')
    let json: any = null
    try {
      json = text ? JSON.parse(text) : null
    } catch {
      json = null
    }
    console.log('[resend] status:', res.status, 'body:', text)
    if (!res.ok) {
      const errMsg = json?.message || json?.error || text || `Resend returned ${res.status}`
      console.error('[resend] rejected:', errMsg)
      return { emailSent: false, emailError: String(errMsg) }
    }
    return { emailSent: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[resend] exception:', msg)
    return { emailSent: false, emailError: msg }
  }
}

export async function POST(req: NextRequest) {
  let body: CreateBody | IncomingRow | IncomingRow[]
  try {
    body = (await req.json()) as CreateBody | IncomingRow | IncomingRow[]
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 })
  }

  const supabase = serviceClient()
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: 'Server is not configured. Missing Supabase service role key.' },
      { status: 500 },
    )
  }

  let buyerId = ''
  let buyerEmail = ''
  let buyerName = ''
  let rows: IncomingRow[] = []

  if (Array.isArray(body)) {
    rows = body
  } else if (body && typeof body === 'object') {
    const b = body as CreateBody & IncomingRow
    if (Array.isArray(b.rows)) rows = b.rows
    else if (Array.isArray(b.orders)) rows = b.orders
    else if (b.crop_id || b.buyer_id || b.farmer_id) rows = [b as IncomingRow]
    buyerId = String(b.buyerId || b.buyer_id || '').trim()
    buyerEmail = String(b.buyerEmail || b.buyer_email || '').trim()
    buyerName = String(b.buyerName || b.buyer_name || '').trim()
  }

  if (rows.length === 0) {
    return NextResponse.json({ success: false, error: 'No order rows provided.' }, { status: 400 })
  }

  // Resolve authenticated buyer from Supabase Auth when a bearer token is provided.
  const authHeader = req.headers.get('authorization') || ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (token) {
    const ac = anonClient()
    if (ac) {
      try {
        const { data } = await ac.auth.getUser(token)
        if (data?.user?.id) buyerId = data.user.id
        if (data?.user?.email) buyerEmail = data.user.email
      } catch {
        // ignore
      }
    }
  }

  // Resolve buyer email from profiles if not provided.
  if (!buyerEmail && buyerId) {
    try {
      const { data } = await supabase
        .from('profiles')
        .select('email, full_name')
        .eq('id', buyerId)
        .maybeSingle()
      if (data?.email) buyerEmail = String(data.email)
      if (!buyerName && data?.full_name) buyerName = String(data.full_name)
    } catch {
      // ignore
    }
  }

  // Also check row-level buyer_email.
  for (const r of rows) {
    if (!buyerEmail && r.buyer_email) buyerEmail = String(r.buyer_email).trim()
  }

  if (!buyerEmail) {
    return NextResponse.json(
      { success: false, error: 'Please log in again to place an order. Buyer email is missing.' },
      { status: 400 },
    )
  }

  const inserted: Array<Record<string, unknown>> = []
  let lastEmailSent = false
  let lastEmailError: string | undefined

  for (const row of rows) {
    const rowBuyerId = String(row.buyer_id || buyerId || '').trim()
    if (!rowBuyerId) {
      return NextResponse.json({ success: false, error: 'Buyer ID is required.' }, { status: 400 })
    }

    const otp = crypto.randomInt(1000, 10000).toString()
    const orderCode = `FF-2026-${crypto.randomInt(1000, 10000)}`

    const payload: Record<string, unknown> = {
      quantity: row.quantity,
      quantity_kg: row.quantity_kg ?? row.quantity,
      total_price: row.total_price,
      total_amount: row.total_amount ?? row.total_price,
      status: row.status || 'pending',
      delivery_address: row.delivery_address,
      delivery_otp: otp,
      otp,
      order_code: orderCode,
      buyer_id: rowBuyerId,
    }
    if (row.crop_id) payload.crop_id = row.crop_id
    if (row.farmer_id) payload.farmer_id = row.farmer_id
    if (row.payment_mode) payload.payment_mode = row.payment_mode
    if (row.payment_status) payload.payment_status = row.payment_status
    if (row.price_per_kg !== undefined) payload.price_per_kg = row.price_per_kg
    if (row.crop_name) payload.crop_name = row.crop_name
    if (row.buyer_name || buyerName) payload.buyer_name = row.buyer_name || buyerName
    if (row.farmer_name) payload.farmer_name = row.farmer_name
    if (row.buyer_phone) payload.buyer_phone = row.buyer_phone
    if (row.farmer_phone) payload.farmer_phone = row.farmer_phone
    if (row.village) payload.village = row.village
    if (row.phone) payload.phone = row.phone

    const { data, error } = await supabase
      .from('orders')
      .insert(payload)
      .select()
      .single()

    if (error) {
      console.error('orders insert error:', error)
      return NextResponse.json({ success: false, error: error.message || 'Could not place order' }, { status: 500 })
    }

    const rowEmail = row.buyer_email || buyerEmail
    const cropName = row.crop_name || 'Crop'
    const quantity = Number(row.quantity ?? row.quantity_kg ?? 0)
    const totalAmount = Number(row.total_price ?? row.total_amount ?? 0)

    const emailResult = await sendResendEmail({
      to: rowEmail,
      orderCode,
      cropName,
      quantity,
      totalAmount,
      otp,
    })
    lastEmailSent = emailResult.emailSent
    lastEmailError = emailResult.emailError

    inserted.push({
      id: data?.id,
      order_code: orderCode,
      delivery_otp: otp,
      buyer_id: rowBuyerId,
      crop_name: row.crop_name,
      quantity: row.quantity,
      total_price: row.total_price,
      emailSent: emailResult.emailSent,
      emailError: emailResult.emailError,
    })
  }

  return NextResponse.json({
    success: true,
    orders: inserted,
    emailSent: lastEmailSent,
    emailError: lastEmailError,
  })
}
