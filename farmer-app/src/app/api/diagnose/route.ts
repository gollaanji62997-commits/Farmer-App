import { NextRequest, NextResponse } from 'next/server'

type Lang = 'te' | 'en'

type DiagnoseRequest = {
  imageBase64?: string
  mimeType?: string
  language?: Lang
}

const SYSTEM_PROMPT = `You are an expert agricultural plant pathologist. FIRST, strictly inspect if the image clearly shows a real plant, crop, leaf, stem, fruit, or vegetable.

- If the image shows a human face/person, animal, wall, furniture, gadget, text screenshot, food dish, sky, or anything that is NOT a real crop/plant leaf, OR if it is too blurry/dark to judge, you MUST return ONLY this JSON:
  {"isPlant":false,"status":"INVALID_IMAGE","message_te":"ఇది పంట ఆకు ఫోటో కాదు. దయచేసి స్పష్టమైన పంట లేదా ఆకు ఫోటోను మాత్రమే అప్‌లోడ్ చేయండి.","message_en":"This does not appear to be a crop or leaf photo. Please upload a clear photo of a plant or leaf."}

- ONLY if it IS a real crop/plant leaf, identify the SINGLE most likely condition (Healthy OR specific disease/pest) without vague hedging. Return ONLY valid JSON:
  {"isPlant":true,"status":"HEALTHY"|"DISEASED","crop":"...","disease":"...","confidence":0-100,"severity":"None"|"Low"|"Moderate"|"Severe","cause_te":"...","cause_en":"...","treatment_te":"...","treatment_en":"...","dosage_te":"...","dosage_en":"...","organic_te":"...","organic_en":"...","best_time_te":"...","best_time_en":"..."}`

function stripFences(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
}

function errorResponse(status: number, message: string, reason?: unknown) {
  if (reason) console.error('diagnose:', message, reason)
  else console.error('diagnose:', message)
  return NextResponse.json({ success: false, status, message }, { status })
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY

  let body: DiagnoseRequest
  try {
    body = (await req.json()) as DiagnoseRequest
  } catch (err) {
    return errorResponse(400, 'Invalid request body. Please retry.', err)
  }

  const { imageBase64, mimeType, language } = body || {}
  if (!imageBase64) {
    return errorResponse(400, 'No image provided. Please upload a leaf photo and retry.')
  }

  const cleanBase64 = imageBase64.includes(',')
    ? imageBase64.split(',').pop() || ''
    : imageBase64

  // Guard against very large payloads.
  if (!cleanBase64 || cleanBase64.length > 4_000_000) {
    return errorResponse(413, 'Image is too large. Please choose a smaller photo and retry.')
  }

  if (!apiKey || !apiKey.trim()) {
    return errorResponse(503, 'AI diagnosis service is not configured. Please contact support or retry later.')
  }

  const mime = mimeType && mimeType.trim() ? mimeType : 'image/jpeg'
  const lang = language === 'te' ? 'te' : 'en'
  const langHint =
    lang === 'te'
      ? 'Respond with Telugu text in the _te fields and English in the _en fields.'
      : 'Respond with English text in the _en fields and Telugu in the _te fields.'

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`

  let geminiRes: Response
  try {
    geminiRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: `${SYSTEM_PROMPT}\n\n${langHint}` },
              { inline_data: { mime_type: mime, data: cleanBase64 } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    })
  } catch (err) {
    return errorResponse(502, 'Could not reach the AI diagnosis service. Please retry.', err)
  }

  if (!geminiRes.ok) {
    const text = await geminiRes.text().catch(() => '')
    console.error('diagnose: Gemini HTTP error', geminiRes.status, text)
    return errorResponse(502, 'AI diagnosis service returned an error. Please retry.')
  }

  let data: any
  try {
    data = await geminiRes.json()
  } catch (err) {
    return errorResponse(502, 'Invalid response from AI diagnosis service. Please retry.', err)
  }

  const rawText =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ??
    data?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).join('') ??
    ''

  const cleaned = stripFences(String(rawText))
  let parsed: any
  try {
    parsed = JSON.parse(cleaned)
  } catch (err) {
    console.error('diagnose: JSON parse failed', err, rawText)
    return errorResponse(502, 'Could not read the AI diagnosis result. Please retry.')
  }

  if (!parsed || typeof parsed !== 'object') {
    return errorResponse(502, 'Could not read the AI diagnosis result. Please retry.')
  }

  return NextResponse.json({ success: true, ...parsed })
}