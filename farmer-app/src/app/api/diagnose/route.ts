import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 60
export const dynamic = 'force-dynamic'

type DiagnoseBody = {
  imageBase64?: string
  mimeType?: string
}

const MAX_BASE64_LENGTH = 8 * 1024 * 1024

const PROMPT = `Identify the SINGLE most likely disease on this crop leaf. Return strictly:
{
  "is_crop_leaf": true,
  "crop": "Chilli / మిర్చి",
  "disease": "Cercospora Leaf Spot (ఆకు మచ్చ తెగులు)",
  "confidence": 98,
  "symptoms": "Circular brown spots with yellow halos on leaves.",
  "medicine": "Carbendazim 50% WP (కార్బెండజిమ్) - 1g / 1 Liter water or Mancozeb 75% WP - 2.5g / 1 Liter water",
  "prevention": "Remove infected leaves; spray in morning."
}
If the image is not a crop leaf, return:
{"is_crop_leaf":false,"crop":"","disease":"","confidence":0,"symptoms":"","medicine":"","prevention":"Please retake a clear, close-up photo in bright daylight."}
Return ONLY valid JSON. No markdown.`

function geminiErrorDetails(data: unknown, text: string, status: number): string {
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>
    const err = obj.error
    if (err && typeof err === 'object') {
      const msg = (err as Record<string, unknown>).message
      if (typeof msg === 'string' && msg.trim()) return msg.trim()
    }
    if (typeof err === 'string' && err.trim()) return err.trim()
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message.trim()
  }
  if (text.trim()) return text.trim().slice(0, 500)
  return `HTTP ${status}`
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as DiagnoseBody | null
    const mimeType = typeof body?.mimeType === 'string' && body.mimeType ? body.mimeType : 'image/jpeg'
    const imageBase64 = (body?.imageBase64 || '').replace(/^data:image\/\w+;base64,/, '')

    if (!imageBase64) {
      return NextResponse.json({ success: false, message: 'Leaf image is required.' }, { status: 400 })
    }
    if (imageBase64.length > MAX_BASE64_LENGTH) {
      return NextResponse.json({ success: false, message: 'Image is too large. Please choose a smaller photo.' }, { status: 413 })
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { success: false, message: 'GEMINI_API_KEY is missing in environment variables.' },
        { status: 500 },
      )
    }

    const payload = {
      contents: [{ parts: [{ text: PROMPT }, { inlineData: { mimeType, data: imageBase64 } }] }],
      generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
    }

    const model = 'gemini-2.5-flash'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    })
    const text = await res.text()
    let data: unknown = null
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }

    if (!res.ok) {
      const details = geminiErrorDetails(data, text, res.status)
      return NextResponse.json(
        { success: false, message: `Gemini API Error (${res.status}): ${details}` },
        { status: res.status || 502 },
      )
    }

    const replyText =
      typeof (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)?.candidates?.[0]
        ?.content?.parts?.[0]?.text === 'string'
        ? ((data as { candidates: Array<{ content: { parts: Array<{ text: string }> } }> }).candidates[0].content.parts[0]
            .text as string)
        : ''

    if (!replyText) {
      return NextResponse.json(
        { success: false, message: `Gemini API Error (${res.status}): No response text from Gemini.` },
        { status: 502 },
      )
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(replyText)
    } catch {
      return NextResponse.json(
        { success: false, message: `Gemini API Error (502): Invalid JSON from Gemini.` },
        { status: 502 },
      )
    }

    if (!parsed || typeof parsed !== 'object' || typeof (parsed as { is_crop_leaf?: unknown }).is_crop_leaf !== 'boolean') {
      return NextResponse.json(
        { success: false, message: `Gemini API Error (502): Invalid response from Gemini.` },
        { status: 502 },
      )
    }

    return NextResponse.json({ success: true, ...(parsed as Record<string, unknown>) })
  } catch (error) {
    console.error('diagnose error:', error)
    const msg = error instanceof Error ? error.message : String(error)
    return NextResponse.json({ success: false, message: `Gemini API Error (500): ${msg}` }, { status: 500 })
  }
}