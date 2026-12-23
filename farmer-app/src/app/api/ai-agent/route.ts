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

function resolveIntent(message: string, language: AgentLanguageCode): { reply: string; actionButton: ActionButton } {
  const lower = message.toLowerCase()
  const te = language === 'te'
  if (lower.includes('mandi') || lower.includes('ధర') || lower.includes('rate') || lower.includes('price') || lower.includes('tomato')) {
    return {
      reply: te ? 'మండి ధరలు మండి పేజీలో చూడవచ్చు.' : 'You can view live mandi prices on the Mandi page.',
      actionButton: { label: 'మండి ధరలు చూడండి (Go to Mandi Prices)', route: '/mandi' },
    }
  }
  if (lower.includes('order') || lower.includes('ఆర్డర్')) {
    return {
      reply: te ? 'మీ ఆర్డర్లు ఆర్డర్ల పేజీలో చూడవచ్చు.' : 'You can view your orders on the Orders page.',
      actionButton: { label: 'లైవ్ ఆర్డర్లు చూడండి (View My Orders)', route: '/orders' },
    }
  }
  if (lower.includes('scan') || lower.includes('disease') || lower.includes('రోగ') || lower.includes('leaf') || lower.includes('ఆకు')) {
    return {
      reply: te ? 'AI స్కానర్‌తో ఆకు వ్యాధిని స్కాన్ చేయండి.' : 'Scan leaf disease with the AI scanner.',
      actionButton: { label: 'AI స్కానర్ ఓపెన్ చేయండి (Open Scanner)', route: '/disease-scanner' },
    }
  }
  if (lower.includes('sell') || lower.includes('అమ్మ') || lower.includes('listing')) {
    return {
      reply: te ? 'పంటను అమ్మడానికి Sell Crop పేజీ ఉపయోగించండి.' : 'Use Sell Crop to list your produce.',
      actionButton: { label: 'పంట అమ్మండి (Sell Crop)', route: '/sell' },
    }
  }
  if (lower.includes('transport') || lower.includes('ట్రాన్స్') || lower.includes('truck') || lower.includes('drone') || lower.includes('డ్రోన్')) {
    return {
      reply: te ? 'ట్రాన్స్‌పోర్ట్ బుకింగ్ పేజీలో బుక్ చేయండి.' : 'Book transport on the transport page.',
      actionButton: { label: 'ట్రాన్స్‌పోర్ట్ బుక్ చేయండి (Book Transport)', route: '/transport' },
    }
  }
  return { reply: te ? 'నేను మీకు సహాయం చేయగలను. ఫీచర్ ఎంచుకోండి.' : 'I can help you. Choose a feature.', actionButton: null }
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
- Scanning leaf disease with AI camera -> route "/disease-scanner" (AI Scanner).
- Live APMC mandi rates / market prices -> route "/mandi".
- Shared transport pooling / booking transport -> route "/transport".
- Orders / live orders -> route "/orders".
- Profile, language settings -> route "/profile" (or "/farmer/profile", "/language").

Rules:
- Answer the user's question about where a feature is or how to do something.
- If the question needs a screen, return actionButton with a clear label in ${languageName} and the exact route.
- Prefer these Next Step labels when relevant:
  - Mandi prices: "మండి ధరలు చూడండి (Go to Mandi Prices)"
  - Orders: "లైవ్ ఆర్డర్లు చూడండి (View My Orders)"
  - Scanner: "AI స్కానర్ ఓపెన్ చేయండి (Open Scanner)"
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
    const intent = resolveIntent(message, language)
    if (!apiKey || !apiKey.trim()) {
      console.error('ai-agent: GEMINI_API_KEY is not configured')
      return NextResponse.json({ success: false, message: 'AI help service is not configured. Please retry later.' }, { status: 503 })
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
      console.error('ai-agent: Gemini HTTP error', res.status, data)
      return NextResponse.json({ success: false, message: 'AI help service returned an error. Please retry.' }, { status: 502 })
    }

    const replyText =
      typeof (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)?.candidates?.[0]
        ?.content?.parts?.[0]?.text === 'string'
        ? ((data as { candidates: Array<{ content: { parts: Array<{ text: string }> } }> }).candidates[0].content.parts[0]
            .text as string)
        : ''

    if (!replyText) {
      console.error('ai-agent: empty reply from Gemini')
      return NextResponse.json({ success: false, message: 'AI help service returned an empty reply. Please retry.' }, { status: 502 })
    }

    let parsed: any
    try {
      parsed = JSON.parse(replyText)
    } catch {
      return NextResponse.json({ success: false, message: 'Could not parse reply.' }, { status: 502 })
    }

    const parsedActionButton =
      parsed.actionButton && typeof parsed.actionButton.label === 'string' && typeof parsed.actionButton.route === 'string'
        ? { label: parsed.actionButton.label, route: parsed.actionButton.route }
        : null

    return NextResponse.json({
      success: true,
      demo: false,
      reply: typeof parsed.reply === 'string' && parsed.reply ? parsed.reply : intent.reply,
      actionButton: parsedActionButton || intent.actionButton,
    })
  } catch (error) {
    console.error('ai-agent error:', error)
    return NextResponse.json({ success: false, message: 'AI help service failed. Please retry.' }, { status: 500 })
  }
}
