import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

type AgentLanguageCode = 'en' | 'hi' | 'te' | 'kn' | 'mr' | 'gu' | 'or' | 'pa' | 'bn' | 'ta'

type AgentBody = {
  message?: string
  language?: string
}

type ActionButton = { label: string; route: string } | null

const LANGUAGE_NAMES: Record<AgentLanguageCode, string> = {
  en: 'English',
  hi: 'Hindi',
  te: 'Telugu',
  kn: 'Kannada',
  mr: 'Marathi',
  gu: 'Gujarati',
  or: 'Odia',
  pa: 'Punjabi',
  bn: 'Bangla',
  ta: 'Tamil',
}

const LANGUAGE_ALIASES: Record<string, AgentLanguageCode> = {
  english: 'en',
  hindi: 'hi',
  telugu: 'te',
  kannada: 'kn',
  marathi: 'mr',
  gujarati: 'gu',
  odia: 'or',
  odiya: 'or',
  oriya: 'or',
  punjabi: 'pa',
  bangla: 'bn',
  bengali: 'bn',
  tamil: 'ta',
}

function resolveLanguage(input: unknown): AgentLanguageCode {
  if (typeof input !== 'string') return 'te'
  const key = input.trim().toLowerCase()
  if (key in LANGUAGE_NAMES) return key as AgentLanguageCode
  if (key in LANGUAGE_ALIASES) return LANGUAGE_ALIASES[key]
  return 'te'
}

function buildPrompt(language: AgentLanguageCode): string {
  const languageName = LANGUAGE_NAMES[language]
  return `You are FreshFarm AI Helper, a friendly guide for farmers and buyers using the FreshFarm app.

Write the reply in ${languageName} (${languageName} script). Keep it short, simple and friendly (2-4 sentences).

You know these app routes and features:
- Selling crops / creating a listing -> route "/sell" (Farmer dashboard "Sell Crop").
- Scanning leaf disease with AI camera -> route "/farmer/advisory" (AI Camera / LeafDiseaseDiagnostic).
- Live APMC mandi rates / market prices -> route "/mandi".
- Shared transport pooling / booking transport -> route "/transport".
- Profile, orders, language settings -> route "/profile" (or "/farmer/profile", "/buyer/orders", "/language").

Rules:
- Answer the user's question about where a feature is or how to do something.
- If the question needs a screen, return actionButton with a clear label in ${languageName} and the exact route.
- If no navigation is needed, set actionButton to null.
- Never invent routes other than those listed.

Return ONLY valid JSON:
{
  "reply": string,
  "actionButton": { "label": string, "route": string } | null
}`
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as AgentBody | null
    const language = resolveLanguage(body?.language)
    const message = typeof body?.message === 'string' ? body.message.trim() : ''
    if (!message) {
      return NextResponse.json({ success: false, message: 'Message is required.' }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      const lower = message.toLowerCase()
      let reply = language === 'te'
        ? 'నేను మీకు సహాయం చేయగలను. దయచేసి ఫీచర్ ఎంచుకోండి.'
        : 'I can help you. Please choose a feature.'
      let actionButton: ActionButton = null
      if (lower.includes('sell') || lower.includes('అమ్మ') || lower.includes('बेच')) {
        actionButton = { label: language === 'te' ? 'పంట అమ్మండి' : 'Sell Crop', route: '/sell' }
      } else if (lower.includes('leaf') || lower.includes('scan') || lower.includes('రోగ') || lower.includes('रोग')) {
        actionButton = { label: language === 'te' ? 'ఆకు స్కాన్' : 'Scan Leaf', route: '/farmer/advisory' }
      } else if (lower.includes('mandi') || lower.includes('ధర') || lower.includes('भाव')) {
        actionButton = { label: language === 'te' ? 'మండి ధరలు' : 'Mandi Prices', route: '/mandi' }
      } else if (lower.includes('transport') || lower.includes('ట్రాన్స్') || lower.includes('परिवहन')) {
        actionButton = { label: language === 'te' ? 'ట్రాన్స్‌పోర్ట్' : 'Transport', route: '/transport' }
      } else if (lower.includes('profile') || lower.includes('order') || lower.includes('ప్రొఫైల్')) {
        actionButton = { label: language === 'te' ? 'ప్రొఫైల్' : 'Profile', route: '/profile' }
      }
      return NextResponse.json({ success: true, demo: true, reply, actionButton })
    }

    const model = 'gemini-3.5-flash-lite'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const payload = {
      contents: [{ parts: [{ text: buildPrompt(language) }, { text: `User question: ${message}` }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    })
    const data = await res.json().catch(() => null)
    if (!res.ok) {
      const msg = (data as { error?: { message?: string } } | null)?.error?.message || 'Gemini API request failed'
      return NextResponse.json({ success: false, status: res.status, message: msg }, { status: 502 })
    }

    const replyText =
      typeof (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)?.candidates?.[0]
        ?.content?.parts?.[0]?.text === 'string'
        ? ((data as { candidates: Array<{ content: { parts: Array<{ text: string }> } }> }).candidates[0].content.parts[0]
            .text as string)
        : ''

    if (!replyText) {
      return NextResponse.json({ success: false, message: 'No reply generated.' }, { status: 502 })
    }

    let parsed: any
    try {
      parsed = JSON.parse(replyText)
    } catch {
      return NextResponse.json({ success: false, message: 'Could not parse reply.' }, { status: 502 })
    }

    const actionButton =
      parsed.actionButton && typeof parsed.actionButton.label === 'string' && typeof parsed.actionButton.route === 'string'
        ? { label: parsed.actionButton.label, route: parsed.actionButton.route }
        : null

    return NextResponse.json({
      success: true,
      demo: false,
      reply: typeof parsed.reply === 'string' ? parsed.reply : '',
      actionButton,
    })
  } catch (error) {
    console.error('ai-agent error:', error)
    return NextResponse.json({ success: false, message: 'Failed to get help. Please try again.' }, { status: 500 })
  }
}
