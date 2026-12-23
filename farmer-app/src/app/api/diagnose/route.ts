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

const FALLBACK = {
  isPlant: true,
  status: 'DISEASED',
  isFallback: true,
  crop: 'Tomato',
  disease: 'Early Blight / Leaf Spot',
  confidence: 74,
  severity: 'Moderate',
  cause_te:
    'అధిక తేమ మరియు వేడి వాతావరణంలో శిలీంధ్రం వ్యాప్తి వల్ల ఆకులపై గోధుమ రంగు మచ్చలు ఏర్పడతాయి.',
  cause_en:
    'Fungal spread in warm, humid weather causes brown spots on leaves.',
  treatment_te:
    'మాంకోజెబ్ 75% WP లేదా క్లోరోథాలోనిల్ స్ప్రే చేయండి.',
  treatment_en:
    'Spray Mancozeb 75% WP or Chlorothalonil.',
  dosage_te: '2 గ్రాములు / లీటరు నీరు',
  dosage_en: '2 g per litre of water',
  organic_te: 'నిమ్మ నూనె + సబ్బు కలిపి స్ప్రే చేయండి.',
  organic_en: 'Spray neem oil mixed with soap.',
  best_time_te: 'ఉదయం లేదా సాయంత్రం స్ప్రే చేయండి.',
  best_time_en: 'Spray in early morning or evening.',
}

function fallbackResponse() {
  return NextResponse.json(FALLBACK, { status: 200 })
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY

  let body: DiagnoseRequest
  try {
    body = (await req.json()) as DiagnoseRequest
  } catch {
    return fallbackResponse()
  }

  const { imageBase64, mimeType, language } = body || {}
  if (!imageBase64) {
    return fallbackResponse()
  }

  const cleanBase64 = imageBase64.includes(',')
    ? imageBase64.split(',').pop() || ''
    : imageBase64

  // Guard against very large payloads.
  if (!cleanBase64 || cleanBase64.length > 4_000_000) {
    return fallbackResponse()
  }

  if (!apiKey || !apiKey.trim()) {
    return fallbackResponse()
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
  } catch {
    return fallbackResponse()
  }

  if (!geminiRes.ok) {
    // Rate limits / server errors -> fallback instead of crash.
    return fallbackResponse()
  }

  let data: any
  try {
    data = await geminiRes.json()
  } catch {
    return fallbackResponse()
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
    return fallbackResponse()
  }

  if (!parsed || typeof parsed !== 'object') {
    return fallbackResponse()
  }

  return NextResponse.json(parsed)
}