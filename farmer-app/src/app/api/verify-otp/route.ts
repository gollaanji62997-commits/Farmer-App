import { NextRequest, NextResponse } from 'next/server'
import {
  readOtpRecord,
  writeOtpRecord,
  clearOtpRecord,
  hashOtp,
  safeEqual,
  MAX_ATTEMPTS,
} from '../_lib/otp'

type VerifyOtpRequest = {
  email?: string
  otp?: string
  purpose?: string
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production' && !process.env.OTP_SECRET) {
    return NextResponse.json(
      { success: false, error: 'OTP service is not configured.' },
      { status: 500 },
    )
  }
  let body: VerifyOtpRequest
  try {
    body = (await req.json()) as VerifyOtpRequest
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 })
  }

  const email = (body?.email || '').trim().toLowerCase()
  const otp = (body?.otp || '').trim()
  const purpose = (body?.purpose || 'verification').trim() || 'verification'

  if (!email || !EMAIL_REGEX.test(email)) {
    return NextResponse.json({ success: false, error: 'Invalid email format.' }, { status: 400 })
  }
  if (!/^\d{6}$/.test(otp)) {
    return NextResponse.json({ success: false, error: 'Enter the 6-digit OTP.' }, { status: 400 })
  }

  const record = await readOtpRecord()
  if (!record || record.email !== email || record.purpose !== purpose) {
    return NextResponse.json({ success: false, error: 'Invalid or expired OTP.' }, { status: 400 })
  }

  const now = Date.now()
  if (now > record.expiresAt) {
    const res = NextResponse.json({ success: false, error: 'OTP expired. Please request a new one.' }, { status: 400 })
    clearOtpRecord(res)
    return res
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    const res = NextResponse.json({ success: false, error: 'Too many attempts. Please request a new OTP.' }, { status: 429 })
    clearOtpRecord(res)
    return res
  }

  const candidateHash = hashOtp(otp)
  if (!safeEqual(candidateHash, record.hash)) {
    record.attempts += 1
    const res = NextResponse.json({ success: false, error: 'Invalid or expired OTP.' }, { status: 400 })
    if (record.attempts >= MAX_ATTEMPTS) {
      clearOtpRecord(res)
    } else {
      writeOtpRecord(res, record)
    }
    return res
  }

  const res = NextResponse.json({ success: true })
  clearOtpRecord(res)
  return res
}
