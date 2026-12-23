import { NextRequest, NextResponse } from 'next/server'
import * as nodemailer from 'nodemailer'

type SendOtpRequest = {
  email?: string
  otp?: string
  purpose?: string
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OTP_REGEX = /^\d{4,6}$/

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function POST(req: NextRequest) {
  let body: SendOtpRequest
  try {
    body = (await req.json()) as SendOtpRequest
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid request body.' },
      { status: 400 }
    )
  }

  const email = (body?.email || '').trim()
  const otp = (body?.otp || '').trim()
  const purpose = (body?.purpose || 'verification').trim() || 'verification'

  if (!email || !EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { success: false, error: 'Invalid email format.' },
      { status: 400 }
    )
  }

  if (!otp || !OTP_REGEX.test(otp)) {
    return NextResponse.json(
      { success: false, error: 'OTP must be 4 to 6 digits.' },
      { status: 400 }
    )
  }

  try {
    const gmailUser = process.env.GMAIL_USER
    const gmailPass = process.env.GMAIL_APP_PASSWORD

    if (!gmailUser || !gmailPass) {
      return NextResponse.json(
        { success: false, error: 'Email service is not configured. Missing Gmail credentials.' },
        { status: 500 }
      )
    }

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
          This OTP is valid for a short time. Do not share it with anyone.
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

    return NextResponse.json({ success: true })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send OTP email.'
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
}
