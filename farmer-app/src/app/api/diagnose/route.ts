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

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || !apiKey.trim()) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is missing. Please add it to .env.local.' },
      { status: 500 },
    )
  }

  let body: DiagnoseRequest
  try {
    body = (await req.json()) as DiagnoseRequest
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { imageBase64, mimeType, language } = body
  if (!imageBase64) {
    return NextResponse.json({ error: 'imageBase64 is required.' }, { status: 400 })
  }

  const cleanBase64 = imageBase64.includes(',')
    ? imageBase64.split(',').pop() || ''
    : imageBase64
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
    return NextResponse.json(
      { error: 'Failed to reach Gemini API.' },
      { status: 500 },
    )
  }

  if (!geminiRes.ok) {
    const text = await geminiRes.text().catch(() => '')
    return NextResponse.json(
      { error: `Gemini API error: ${geminiRes.status} ${text}`.trim() },
      { status: 500 },
    )
  }

  let data: any
  try {
    data = await geminiRes.json()
  } catch {
    return NextResponse.json({ error: 'Invalid Gemini response.' }, { status: 500 })
  }

  const rawText =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ??
    data?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).join('') ??
    ''

  const cleaned = stripFences(String(rawText))
  let parsed: any
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    return NextResponse.json(
      { error: 'Could not parse diagnosis result.' },
      { status: 500 },
    )
  }

  return NextResponse.json(parsed)
}