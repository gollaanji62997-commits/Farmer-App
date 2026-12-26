import { NextRequest, NextResponse } from 'next/server'

type Lang = 'te' | 'en'

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp']

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status })
}

function stripDataUrlPrefix(value: string): string {
  if (value.includes(',')) return value.split(',').pop() || ''
  return value
}

async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    is_valid_crop: { type: 'BOOLEAN' },
    confidence: { type: 'INTEGER' },
    crop_te: { type: 'STRING' },
    crop_en: { type: 'STRING' },
    severity_te: { type: 'STRING' },
    disease_te: { type: 'STRING' },
    disease_scientific: { type: 'STRING' },
    root_cause_te: { type: 'STRING' },
    recommended_pesticide_te: { type: 'STRING' },
    dosage_per_liter: { type: 'STRING' },
    spray_timing_te: { type: 'STRING' },
    immediate_steps_te: { type: 'ARRAY' },
    prevention_te: { type: 'STRING' },
  },
  required: [
    'is_valid_crop',
    'confidence',
    'crop_te',
    'crop_en',
    'severity_te',
    'disease_te',
    'disease_scientific',
    'root_cause_te',
    'recommended_pesticide_te',
    'dosage_per_liter',
    'spray_timing_te',
    'immediate_steps_te',
    'prevention_te',
  ],
}

const VAGUE_FILTER = /\b(ఆకులు ఎండిపోవడం|వ్యవసాయ అధికారిని సంప్రదించండి|కిసాన్ కాల్ సెంటర్)\b/i

function hasVagueFallback(text: string): boolean {
  return Boolean(text && VAGUE_FILTER.test(text))
}

const PROMPT = `You are an expert plant pathologist helping Indian farmers. Analyze the uploaded image carefully.

Rules:
1. First decide if the image shows a plant leaf. If it is not a plant leaf (person, animal, object, fan, screen, scenery, drawing, toy, blurry/unclear), set is_valid_crop=false and explain why in Telugu in root_cause_te. Leave other fields empty strings and confidence 0.
2. If it is a plant leaf, set is_valid_crop=true and provide a real diagnosis. Do not guess and do not give generic advice like 'check with an agriculture officer'. If you are not sure, set is_valid_crop=false with a clear Telugu reason asking for a clearer photo.
3. Provide one crop name in Telugu and English, one disease name in Telugu and its scientific name, one Telugu severity label among తక్కువ / మధ్యస్థం / ఎక్కువ, root cause in Telugu, one recommended pesticide in Telugu, dosage per litre AND per acre in Telugu, spray timing in Telugu, immediate steps as a short array of concise Telugu bullets, and prevention steps in Telugu.
4. Return ONLY valid JSON matching the schema. For dosage_per_liter include both the per-litre dose and the per-acre dose in the same string. For immediate_steps_te return a JSON array of concise Telugu bullets, not a paragraph. Do not wrap the JSON in markdown or extra text.`

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || !apiKey.trim()) {
    return reply({ ok: false, success: false, error: 'AI diagnosis service is not configured. Please contact support.', message: 'AI diagnosis service is not configured. Please contact support.' }, 503)
  }

  let base64 = ''
  let mimeType = 'image/jpeg'
  let language: Lang = 'en'

  const contentType = req.headers.get('content-type') || ''
  try {
    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData()
      const file = form.get('image') || form.get('file')
      if (!(file instanceof File)) {
        return reply({ ok: false, success: false, error: 'No image file provided.', message: 'No image file provided.' }, 400)
      }
      if (file.size === 0) {
        return reply({ ok: false, success: false, error: 'Selected file is empty.', message: 'Selected file is empty.' }, 400)
      }
      if (file.size > 8 * 1024 * 1024) {
        return reply({ ok: false, success: false, error: 'Image is too large. Please choose an image under 8 MB.', message: 'Image is too large. Please choose an image under 8 MB.' }, 413)
      }
      if (!ALLOWED_MIME.includes(file.type)) {
        return reply({ ok: false, success: false, message: 'Unsupported image type. Please upload JPEG/PNG/WebP.' }, 400)
      }
      base64 = await fileToBase64(file)
      mimeType = file.type
      const langField = form.get('language')
      if (langField === 'te' || langField === 'en') language = langField
    } else {
      const body = await req.json().catch(() => null)
      if (!body || typeof body !== 'object') {
        return reply({ ok: false, success: false, error: 'Invalid request body.', message: 'Invalid request body.' }, 400)
      }
      const image = (body as any).imageBase64 || (body as any).image
      if (!image || typeof image !== 'string') {
        return reply({ ok: false, success: false, error: 'No image provided. Please upload a leaf photo.', message: 'No image provided. Please upload a leaf photo.' }, 400)
      }
      base64 = stripDataUrlPrefix(image)
      if (!base64) {
        return reply({ ok: false, success: false, error: 'Invalid image data.', message: 'Invalid image data.' }, 400)
      }
      if (base64.length > 4_000_000) {
        return reply({ ok: false, success: false, error: 'Image is too large. Please choose a smaller photo.', message: 'Image is too large. Please choose a smaller photo.' }, 413)
      }
      const mt = (body as any).mimeType
      if (mt && typeof mt === 'string' && mt.trim()) {
        mimeType = mt.trim()
      }
      if (!ALLOWED_MIME.includes(mimeType)) {
        return reply({ ok: false, success: false, message: 'Unsupported image type. Please upload JPEG/PNG/WebP.' }, 400)
      }
      const langField = (body as any).language
      if (langField === 'te' || langField === 'en') language = langField
    }
  } catch (err) {
    console.error('crop-doctor: request parse error', err)
            return reply({ ok: false, success: false, error: 'Invalid request. Please retry.', message: 'Invalid request. Please retry.' }, 400)
  }

  const langHint =
    language === 'te'
      ? 'Respond with Telugu text in the Te fields and English in the En fields.'
      : 'Respond with English text in the En fields and Telugu in the Te fields.'

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${PROMPT}\n\n${langHint}` }, { inline_data: { mime_type: mimeType, data: base64 } }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    })

    if (!res.ok) {
      const text = await res.text().catch(() => '')
      console.error('crop-doctor: gemini error', res.status, text)
      return reply({
        ok: false,
        success: false,
        error: `Gemini HTTP ${res.status}: ${text.slice(0, 300)}`,
        message: `Gemini HTTP ${res.status}: ${text.slice(0, 300)}`,
      }, 502)
    }

    const data = await res.json()
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.filter((p: any) => !p.thought)
        .map((p: any) => p?.text || '')
        .join('') ?? ''
    if (!text) {
      return reply({ ok: false, success: false, error: 'No diagnosis returned. Please retry.', message: 'No diagnosis returned. Please retry.' }, 502)
    }

    let parsed: any
    try {
      parsed = JSON.parse(text)
    } catch (err) {
      console.error('crop-doctor: JSON parse failed', err, text)
      return reply({ ok: false, success: false, message: 'Invalid diagnosis response. Please retry.' }, 502)
    }

    if (!parsed || typeof parsed !== 'object' || typeof parsed.is_valid_crop !== 'boolean') {
      return reply({ ok: false, success: false, message: 'Invalid diagnosis response. Please retry.' }, 502)
    }

    const raw = {
      is_valid_crop: parsed.is_valid_crop === true,
      confidence: typeof parsed.confidence === 'number' ? Math.max(0, Math.min(100, Math.round(parsed.confidence))) : 0,
      crop_te: String(parsed.crop_te || ''),
      crop_en: String(parsed.crop_en || ''),
      severity_te: String(parsed.severity_te || ''),
      disease_te: String(parsed.disease_te || ''),
      disease_scientific: String(parsed.disease_scientific || ''),
      root_cause_te: String(parsed.root_cause_te || ''),
      recommended_pesticide_te: String(parsed.recommended_pesticide_te || ''),
      dosage_per_liter: String(parsed.dosage_per_liter || ''),
      spray_timing_te: String(parsed.spray_timing_te || ''),
      immediate_steps_te: Array.isArray(parsed.immediate_steps_te) && parsed.immediate_steps_te.every((s: unknown) => typeof s === 'string') ? parsed.immediate_steps_te as readonly string[] : ([] as readonly string[]),
      prevention_te: String(parsed.prevention_te || ''),
    }

    if (raw.is_valid_crop && (hasVagueFallback(raw.disease_te) || hasVagueFallback(raw.recommended_pesticide_te) || hasVagueFallback(raw.spray_timing_te) || hasVagueFallback(raw.prevention_te) || raw.immediate_steps_te.some(hasVagueFallback))) {
      return reply({ ok: false, success: false, error: 'Diagnosis service returned generic advice. Please retry with a clearer leaf photo.', message: 'Diagnosis service returned generic advice. Please retry with a clearer leaf photo.' }, 502)
    }

    return reply({ ok: true, success: true, ...raw })
  } catch (err) {
    console.error('crop-doctor: exception', err)
    return reply({ ok: false, success: false, error: 'Diagnosis service failed. Please retry.', message: 'Diagnosis service failed. Please retry.' }, 502)
  }
}
