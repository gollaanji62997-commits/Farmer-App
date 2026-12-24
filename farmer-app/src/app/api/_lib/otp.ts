import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import crypto from 'crypto'

export const OTP_COOKIE = 'ff_otp'

export const OTP_TTL_MS = 10 * 60 * 1000
export const RESEND_COOLDOWN_MS = 30 * 1000
export const SEND_WINDOW_MS = 15 * 60 * 1000
export const MAX_SENDS = 5
export const MAX_ATTEMPTS = 5

export type OtpRecord = {
  email: string
  purpose: string
  hash: string
  expiresAt: number
  attempts: number
  sendCount: number
  windowStart: number
  lastSentAt: number
}

function secret(): string {
  const otpSecret = process.env.OTP_SECRET
  if (otpSecret) return otpSecret
  // Never use a hard-coded or guessable secret in production/preview.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('OTP_SECRET is not configured.')
  }
  // Development-only fallback so local dev can still run without OTP_SECRET.
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return process.env.SUPABASE_SERVICE_ROLE_KEY
  }
  throw new Error('OTP_SECRET is not configured.')
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', secret()).update(payload).digest('hex')
}

export function encodeRecord(rec: OtpRecord): string {
  const json = JSON.stringify(rec)
  const b64 = Buffer.from(json).toString('base64url')
  return `${b64}.${sign(b64)}`
}

export function decodeRecord(token: string): OtpRecord | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [b64, sig] = parts
  const expected = sign(b64)
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'))) {
      return null
    }
  } catch {
    return null
  }
  try {
    const rec = JSON.parse(Buffer.from(b64, 'base64url').toString()) as OtpRecord
    if (!rec || typeof rec.email !== 'string' || typeof rec.purpose !== 'string') return null
    return rec
  } catch {
    return null
  }
}

export async function readOtpRecord(): Promise<OtpRecord | null> {
  try {
    const store = await cookies()
    const c = store.get(OTP_COOKIE)
    if (!c?.value) return null
    return decodeRecord(c.value)
  } catch {
    return null
  }
}

export function writeOtpRecord(res: NextResponse, rec: OtpRecord): void {
  res.cookies.set(OTP_COOKIE, encodeRecord(rec), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: Math.ceil(OTP_TTL_MS / 1000),
  })
}

export function clearOtpRecord(res: NextResponse): void {
  res.cookies.set(OTP_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

export function generateOtp(): string {
  return String(crypto.randomInt(100000, 1000000))
}

export function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(`${otp}:${secret()}`).digest('hex')
}

export function safeEqual(a: string, b: string): boolean {
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))
  } catch {
    return false
  }
}
