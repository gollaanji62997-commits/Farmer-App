import { NextRequest, NextResponse } from 'next/server'
import * as nodemailer from 'nodemailer'
import {
  readOtpRecord,
  writeOtpRecord,
  generateOtp,
  hashOtp,
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS,
  SEND_WINDOW_MS,
  MAX_SENDS,
} from '../_lib/otp'

type SendOtpRequest = {
  email?: string
  purpose?: string
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ALLOWED_PURPOSES = new Set(['signup', 'login', 'admin_login', 'verification', 'password_reset'])

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production' && !process.env.OTP_SECRET) {
    return NextResponse.json(
      { success: false, error: 'OTP service is not configured.' },
      { status: 500 },
    )
  }
  let body: SendOtpRequest
  try {
    body = (await req.json()) as SendOtpRequest
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 })
  }

  const email = (body?.email || '').trim().toLowerCase()
  const purpose = (body?.purpose || 'verification').trim() || 'verification'

  if (!email || !EMAIL_REGEX.test(email)) {
    return NextResponse.json({ success: false, error: 'Invalid email format.' }, { status: 400 })
  }
  if (!ALLOWED_PURPOSES.has(purpose)) {
    return NextResponse.json({ success: false, error: 'Invalid purpose.' }, { status: 400 })
  }

  const now = Date.now()
  const existing = await readOtpRecord()

  let sendCount = 1
  let windowStart = now
  if (existing && existing.email === email && existing.purpose === purpose) {
    if (now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
      return NextResponse.json(
        { success: false, error: 'Please wait before requesting another OTP.' },
        { status: 429 },
      )
    }
    if (now - existing.windowStart <= SEND_WINDOW_MS) {
      windowStart = existing.windowStart
      sendCount = existing.sendCount + 1
      if (sendCount > MAX_SENDS) {
        return NextResponse.json(
          { success: false, error: 'Too many OTP requests. Please try again later.' },
          { status: 429 },
        )
      }
    } else {
      sendCount = 1
      windowStart = now
    }
  }

  const gmailUser = process.env.GMAIL_USER
  const gmailPass = process.env.GMAIL_APP_PASSWORD
  if (!gmailUser || !gmailPass) {
    return NextResponse.json(
      { success: false, error: 'Email service is not configured. Missing Gmail credentials.' },
      { status: 500 },
    )
  }

  const otp = generateOtp()

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: gmailUser, pass: gmailPass },
    })

    const safePurpose = escapeHtml(purpose)
    const safeOtp = escapeHtml(otp)

    const html = `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #F4F7F5; border-radius: 12px;">
        <h2 style="color: #16A34A; margin: 0 0 8px; font-size: 20px;">FreshFarm AI Verification OTP</h2>
        <p style="color: #374151; margin: 0 0 16px; font-size: 14px;">
          Your one-time password for <strong>${safePurpose}</strong> is:
        </p>
        <p style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #111827; margin: 0 0 16px; text-align: center;">
          ${safeOtp}
        </p>
        <p style="color: #6B7280; font-size: 13px; margin: 0 0 8px;">
          This OTP is valid for 10 minutes. Do not share it with anyone.
        </p>
        <hr style="border: none; border-top: 1px solid #E5E7EB; margin: 16px 0;" />
        <p style="color: #374151; font-size: 13px; margin: 0 0 4px;">
          తెలుగు: మీ వన్-టైమ్ పాస్‌వర్డ్ (OTP) పైన ఉంది. దీన్ని ఎవరితోనూ పంచుకోవద్దు.
        </p>
        <p style="color: #374151; font-size: 13px; margin: 0;">
          English: Your one-time password (OTP) is shown above. Do not share it with anyone.
        </p>
        <p style="color: #9CA3AF; font-size: 11px; margin: 16px 0 0;">— FreshFarm AI</p>
      </div>
    `

    await transporter.sendMail({
      from: `"FreshFarm AI" <${gmailUser}>`,
      to: email,
      subject: 'FreshFarm AI Verification OTP',
      html,
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send OTP email.'
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }

  const record = {
    email,
    purpose,
    hash: hashOtp(otp),
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
    sendCount,
    windowStart,
    lastSentAt: now,
  }

  const res = NextResponse.json({ success: true })
  writeOtpRecord(res, record)
  return res
}
