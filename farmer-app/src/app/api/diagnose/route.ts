import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

type DiagnoseBody = {
  imageBase64?: string
  mimeType?: string
}

const MAX_BASE64_LENGTH = 8 * 1024 * 1024

const ERROR_MESSAGE = 'AI Server error: GEMINI_API_KEY is missing or request failed.'

const PROMPT = `You are an expert plant pathologist. Analyze the uploaded photo with strict honesty.

First verify whether the image actually shows a real plant/crop leaf (is_crop_leaf: boolean).
If it is a human face, body part, wall, floor, remote, text screenshot, animal, or blurry/dark non-leaf object, return:
{ "is_crop_leaf": false, "confidence": 0, "message_te": "ఇది పంట ఆకు కాదు. దయచేసి మొక్క ఆకు యొక్క స్పష్టమైన ఫోటో తీయండి.", "message_en": "Not a crop leaf. Please capture a clear photo of a plant leaf." }

ONLY if is_crop_leaf === true, identify the exact real crop, disease (or healthy status), real visual symptoms seen in that photo, accurate confidence %, and practical pesticide/organic treatment.

Return ONLY valid JSON. When is_crop_leaf is true use this shape:
{
  "is_crop_leaf": true,
  "crop": "exact crop name",
  "disease": "exact disease name or Healthy",
  "symptoms": ["real visual symptom 1", "real visual symptom 2"],
  "confidence": 0-100,
  "treatment": {
    "pesticide": "practical pesticide/chemical name",
    "dosage": "practical dosage",
    "organic": "practical organic treatment"
  }
}
When is_crop_leaf is false return exactly:
{ "is_crop_leaf": false, "confidence": 0, "message_te": "ఇది పంట ఆకు కాదు. దయచేసి మొక్క ఆకు యొక్క స్పష్టమైన ఫోటో తీయండి.", "message_en": "Not a crop leaf. Please capture a clear photo of a plant leaf." }`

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

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ success: false, message: ERROR_MESSAGE }, { status: 500 })
    }

    const model = 'gemini-2.5-flash'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const payload = {
      contents: [{ parts: [{ text: PROMPT }, { inlineData: { mimeType, data: imageBase64 } }] }],
      generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
    }

    const callGemini = async () => {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        cache: 'no-store',
      })
      const data = await res.json().catch(() => null)
      return { res, data }
    }

    let { res, data } = await callGemini()
    if (!res.ok && (res.status === 429 || res.status === 503)) {
      await new Promise((resolve) => setTimeout(resolve, 1200))
      const retry = await callGemini()
      res = retry.res
      data = retry.data
    }

    if (!res.ok) {
      return NextResponse.json({ success: false, message: ERROR_MESSAGE }, { status: res.status || 502 })
    }

    const replyText =
      typeof (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)?.candidates?.[0]
        ?.content?.parts?.[0]?.text === 'string'
        ? ((data as { candidates: Array<{ content: { parts: Array<{ text: string }> } }> }).candidates[0].content.parts[0]
            .text as string)
        : ''

    if (!replyText) {
      return NextResponse.json({ success: false, message: ERROR_MESSAGE }, { status: 502 })
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(replyText)
    } catch {
      return NextResponse.json({ success: false, message: ERROR_MESSAGE }, { status: 502 })
    }

    if (!parsed || typeof parsed !== 'object' || typeof (parsed as { is_crop_leaf?: unknown }).is_crop_leaf !== 'boolean') {
      return NextResponse.json({ success: false, message: ERROR_MESSAGE }, { status: 502 })
    }

    return NextResponse.json({ success: true, ...(parsed as Record<string, unknown>) })
  } catch (error) {
    console.error('diagnose error:', error)
    return NextResponse.json({ success: false, message: ERROR_MESSAGE }, { status: 500 })
  }
}