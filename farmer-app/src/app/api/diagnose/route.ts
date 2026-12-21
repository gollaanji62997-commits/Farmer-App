import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 60

type DiagnoseBody = {
  imageBase64?: string
  mimeType?: string
}

const MAX_BASE64_LENGTH = 8 * 1024 * 1024

const PROMPT = `You are an expert Indian agricultural plant pathologist. Analyze the uploaded crop leaf photo and identify the SINGLE most likely disease. NEVER use vague language like 'might be', 'could be', 'or', or list 2-3 possible diseases. Return strictly JSON with:
- is_crop_leaf (boolean)
- crop_name (string)
- disease_name (string - EXACTLY ONE specific disease name in English and Telugu, e.g. 'Leaf Spot Disease (ఆకు మచ్చ తెగులు)', or 'Healthy Leaf (ఆరోగ్యకరమైన ఆకు)')
- confidence (number 0-100)
- symptoms (1 short sentence explaining why it matches this exact disease)
- exact_medicine (1 specific fungicide/pesticide name with exact dosage per liter of water)
- medicine_name (bold medicine name, e.g. 'CARBENDAZIM 50% WP (Bavistin / కార్బెండజిమ్)')
- dosage (exact dosage badge text, e.g. '1 Gram per 1 Liter of water (1 గ్రాము / 1 లీటర్ నీటికి)')
- application (clear application method sentence)
- severity (Moderate or High)
- prevention (1 short actionable step)
If the image is too blurry or not a crop leaf, set is_crop_leaf: false or confidence < 50 and ask the farmer to retake a clear, close-up photo in bright daylight.

First verify whether the image actually shows a real plant/crop leaf. If it is a human face, body part, wall, floor, remote, text screenshot, animal, or blurry/dark non-leaf object, return:
{ "is_crop_leaf": false, "confidence": 0, "message_te": "ఇది పంట ఆకు కాదు / Not a crop leaf", "message_en": "ఇది పంట ఆకు కాదు / Not a crop leaf", "symptoms": "Please retake a clear, close-up photo in bright daylight." }

Return ONLY valid JSON. When is_crop_leaf is true use this shape:
{
  "is_crop_leaf": true,
  "crop_name": "exact crop name",
  "disease_name": "EXACTLY ONE specific disease name in English and Telugu",
  "confidence": 0-100,
  "symptoms": "1 short sentence explaining why it matches this exact disease",
  "exact_medicine": "1 specific fungicide/pesticide name with exact dosage per liter of water",
  "prevention": "1 short actionable step",
  "message_te": "",
  "message_en": ""
}
When is_crop_leaf is false return exactly:
{ "is_crop_leaf": false, "confidence": 0, "message_te": "ఇది పంట ఆకు కాదు / Not a crop leaf", "message_en": "ఇది పంట ఆకు కాదు / Not a crop leaf", "symptoms": "Please retake a clear, close-up photo in bright daylight." }`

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

    const callGemini = async (model: string) => {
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
      return { res, data, text }
    }

    let { res, data, text } = await callGemini('gemini-3.8-flash')

    if (!res.ok && res.status === 404) {
      const fallback = await callGemini('gemini-3.8-flash')
      res = fallback.res
      data = fallback.data
      text = fallback.text
    }

    if (!res.ok && (res.status === 429 || res.status === 503)) {
      await new Promise((resolve) => setTimeout(resolve, 1200))
      const retry = await callGemini('gemini-3.8-flash')
      res = retry.res
      data = retry.data
      text = retry.text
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