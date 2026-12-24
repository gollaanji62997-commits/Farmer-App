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
    isPlantLeaf: { type: 'BOOLEAN' },
    confidence: { type: 'INTEGER' },
    rejectionReasonTe: { type: 'STRING' },
    rejectionReasonEn: { type: 'STRING' },
    cropNameTe: { type: 'STRING' },
    cropNameEn: { type: 'STRING' },
    diseaseNameTe: { type: 'STRING' },
    diseaseNameEn: { type: 'STRING' },
    severity: { type: 'STRING', enum: ['low', 'medium', 'high'] },
    causeTe: { type: 'STRING' },
    causeEn: { type: 'STRING' },
    chemicalTreatmentTe: { type: 'ARRAY', items: { type: 'STRING' } },
    chemicalTreatmentEn: { type: 'ARRAY', items: { type: 'STRING' } },
    organicTreatmentTe: { type: 'ARRAY', items: { type: 'STRING' } },
    organicTreatmentEn: { type: 'ARRAY', items: { type: 'STRING' } },
    preventionTe: { type: 'ARRAY', items: { type: 'STRING' } },
    preventionEn: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: [
    'isPlantLeaf',
    'confidence',
    'rejectionReasonTe',
    'rejectionReasonEn',
    'cropNameTe',
    'cropNameEn',
    'diseaseNameTe',
    'diseaseNameEn',
    'severity',
    'causeTe',
    'causeEn',
    'chemicalTreatmentTe',
    'chemicalTreatmentEn',
    'organicTreatmentTe',
    'organicTreatmentEn',
    'preventionTe',
    'preventionEn',
  ],
}

const PROMPT = `You are an expert plant pathologist helping Indian farmers. Analyze the uploaded image carefully.

Rules:
1. First decide if the image shows a plant leaf. If it is not a plant leaf (person, animal, object, fan, screen, blurry/unclear), set isPlantLeaf=false and explain why in rejectionReasonTe (Telugu) and rejectionReasonEn (English). Leave other fields empty arrays/strings and confidence 0.
2. If it is a plant leaf, set isPlantLeaf=true and provide a real diagnosis. Do not guess. If you are not sure, set isPlantLeaf=false with a clear rejection reason asking for a clearer photo.
3. Provide crop name, disease name, severity (low/medium/high), cause, chemical treatment steps with medicine name and dosage, organic treatment steps, and prevention steps. Write Telugu fields in simple Telugu and English fields in English.
4. No dummy or hardcoded values. Only report what is visible in the image.

Return ONLY valid JSON matching the schema.`

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || !apiKey.trim()) {
    return reply({ ok: false, success: false, message: 'AI diagnosis service is not configured. Please contact support.' }, 503)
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
        return reply({ ok: false, success: false, message: 'No image file provided.' }, 400)
      }
      if (file.size === 0) {
        return reply({ ok: false, success: false, message: 'Selected file is empty.' }, 400)
      }
      if (file.size > 8 * 1024 * 1024) {
        return reply({ ok: false, success: false, message: 'Image is too large. Please choose an image under 8 MB.' }, 413)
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
        return reply({ ok: false, success: false, message: 'Invalid request body.' }, 400)
      }
      const image = (body as any).imageBase64 || (body as any).image
      if (!image || typeof image !== 'string') {
        return reply({ ok: false, success: false, message: 'No image provided. Please upload a leaf photo.' }, 400)
      }
      base64 = stripDataUrlPrefix(image)
      if (!base64) {
        return reply({ ok: false, success: false, message: 'Invalid image data.' }, 400)
      }
      if (base64.length > 4_000_000) {
        return reply({ ok: false, success: false, message: 'Image is too large. Please choose a smaller photo.' }, 413)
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
    return reply({ ok: false, success: false, message: 'Invalid request. Please retry.' }, 400)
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
      return reply({ ok: false, success: false, message: 'Diagnosis service unavailable. Please retry.' }, 502)
    }

    const data = await res.json()
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.filter((p: any) => !p.thought)
        .map((p: any) => p?.text || '')
        .join('') ?? ''
    if (!text) {
      return reply({ ok: false, success: false, message: 'No diagnosis returned. Please retry.' }, 502)
    }

    let parsed: any
    try {
      parsed = JSON.parse(text)
    } catch (err) {
      console.error('crop-doctor: JSON parse failed', err, text)
      return reply({ ok: false, success: false, message: 'Invalid diagnosis response. Please retry.' }, 502)
    }

    if (!parsed || typeof parsed !== 'object' || typeof parsed.isPlantLeaf !== 'boolean') {
      return reply({ ok: false, success: false, message: 'Invalid diagnosis response. Please retry.' }, 502)
    }

    const result = {
      isPlantLeaf: parsed.isPlantLeaf === true,
      confidence: typeof parsed.confidence === 'number' ? Math.max(0, Math.min(100, Math.round(parsed.confidence))) : 0,
      rejectionReasonTe: String(parsed.rejectionReasonTe || ''),
      rejectionReasonEn: String(parsed.rejectionReasonEn || ''),
      cropNameTe: String(parsed.cropNameTe || ''),
      cropNameEn: String(parsed.cropNameEn || ''),
      diseaseNameTe: String(parsed.diseaseNameTe || ''),
      diseaseNameEn: String(parsed.diseaseNameEn || ''),
      severity: ['low', 'medium', 'high'].includes(parsed.severity) ? parsed.severity : 'low',
      causeTe: String(parsed.causeTe || ''),
      causeEn: String(parsed.causeEn || ''),
      chemicalTreatmentTe: Array.isArray(parsed.chemicalTreatmentTe) ? parsed.chemicalTreatmentTe.map(String) : [],
      chemicalTreatmentEn: Array.isArray(parsed.chemicalTreatmentEn) ? parsed.chemicalTreatmentEn.map(String) : [],
      organicTreatmentTe: Array.isArray(parsed.organicTreatmentTe) ? parsed.organicTreatmentTe.map(String) : [],
      organicTreatmentEn: Array.isArray(parsed.organicTreatmentEn) ? parsed.organicTreatmentEn.map(String) : [],
      preventionTe: Array.isArray(parsed.preventionTe) ? parsed.preventionTe.map(String) : [],
      preventionEn: Array.isArray(parsed.preventionEn) ? parsed.preventionEn.map(String) : [],
    }

    return reply({ ok: true, success: true, ...result })
  } catch (err) {
    console.error('crop-doctor: exception', err)
    return reply({ ok: false, success: false, message: 'Diagnosis service failed. Please retry.' }, 502)
  }
}
