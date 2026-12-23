import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

type Lang = 'te' | 'en'

type DiagnoseRequest = {
  image?: string
  imageBase64?: string
  mimeType?: string
  language?: Lang
}

const MODELS = ['gemini-2.5-flash', 'gemini-3.5-flash-lite']

const HELP = 'మందు కొట్టే ముందు వ్యవసాయ అధికారికి చూపించండి. కిసాన్ కాల్ సెంటర్: 1800-180-1551'
const MEDICINE_FALLBACK = 'మందు కోసం వ్యవసాయ అధికారిని సంప్రదించండి. 1800-180-1551'

const S = { type: 'STRING' }
const E = (...v: string[]) => ({ type: 'STRING', enum: v })

function buildSchema(cropKeys: string[], diseaseKeys: string[]) {
  const ck = cropKeys.length ? cropKeys : ['other']
  const dk = diseaseKeys.length ? diseaseKeys : ['other']
  return {
    type: 'OBJECT',
    properties: {
      category: E('plant', 'person', 'animal', 'object', 'unclear'),
      seen_te: S,
      crop_te: S,
      crop_key: E(...ck),
      status: E('healthy', 'problem', 'unsure'),
      disease_te: S,
      disease_key: E(...dk),
      confidence: E('high', 'medium', 'low'),
      symptoms_te: S,
      advice_te: S,
    },
    required: ['category', 'seen_te', 'crop_te', 'crop_key', 'status', 'disease_te', 'disease_key', 'confidence', 'symptoms_te', 'advice_te'],
  }
}

const PROMPT = `You check crop photos for Indian farmers. Write all *_te fields in simple Telugu.
1. First say what is really in the photo (seen_te). A fan, TV, screen or person is NOT a plant.
2. Never guess. If blurry, dark, too far, or crop is uncertain: category "unclear" or status "unsure".
3. Report a problem only if symptoms are clearly visible; describe them in symptoms_te.
4. If no symptoms are visible, status "healthy" (only for what is visible).
5. Never name any pesticide, fungicide, fertiliser or dose. advice_te: safe non-chemical steps only.
6. crop_te is the crop name in Telugu. crop_key is the matching English key from the provided enum, or "other" if not listed.
7. disease_te is the disease name in Telugu (empty if healthy). disease_key is the matching English key from the provided enum, or "other" if not listed.
Return ONLY valid JSON.`

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status })
}

function stripFences(text: string): string {
  return text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
}

async function fetchKeys(): Promise<{ cropKeys: string[]; diseaseKeys: string[] }> {
  try {
    const { data, error } = await supabase.from('treatments').select('crop_key, disease_key')
    if (error) {
      console.error('diagnose: treatments key fetch error', error)
      return { cropKeys: ['other'], diseaseKeys: ['other'] }
    }
    const crops = new Set<string>()
    const diseases = new Set<string>()
    for (const row of data ?? []) {
      if (row?.crop_key) crops.add(String(row.crop_key))
      if (row?.disease_key) diseases.add(String(row.disease_key))
    }
    crops.add('other')
    diseases.add('other')
    return { cropKeys: Array.from(crops), diseaseKeys: Array.from(diseases) }
  } catch (err) {
    console.error('diagnose: treatments key fetch exception', err)
    return { cropKeys: ['other'], diseaseKeys: ['other'] }
  }
}

type ModelResult =
  | { ok: true; parsed: any }
  | { ok: false; reason: string; status?: number; body?: any }

async function callModel(model: string, image: string, mimeType: string, cropKeys: string[], diseaseKeys: string[], langHint: string, apiKey: string): Promise<ModelResult> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
  const schema = buildSchema(cropKeys, diseaseKeys)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${PROMPT}\n\n${langHint}` }, { inline_data: { mime_type: mimeType, data: image } }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: schema },
      }),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      console.error('diagnose:', model, res.status, text)
      return { ok: false, reason: 'http', status: res.status }
    }
    const data = await res.json()
    const text = data?.candidates?.[0]?.content?.parts?.filter((p: any) => !p.thought).map((p: any) => p?.text || '').join('') ?? ''
    const cleaned = stripFences(String(text))
    let parsed: any
    try {
      parsed = JSON.parse(cleaned)
    } catch (err) {
      console.error('diagnose:', model, 'JSON parse failed', err, text)
      return { ok: false, reason: 'parse' }
    }
    if (!parsed || typeof parsed !== 'object') {
      console.error('diagnose:', model, 'invalid parsed object')
      return { ok: false, reason: 'invalid' }
    }
    return { ok: true, parsed }
  } catch (err) {
    console.error('diagnose:', model, err)
    return { ok: false, reason: 'exception' }
  }
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY

  let body: DiagnoseRequest
  try {
    body = (await req.json()) as DiagnoseRequest
  } catch (err) {
    console.error('diagnose: invalid request body', err)
    return reply({ ok: false, success: false, message: 'Invalid request body. Please retry.' }, 400)
  }

  const image = body?.imageBase64 || body?.image
  const mimeType = body?.mimeType && body.mimeType.trim() ? body.mimeType.trim() : 'image/jpeg'
  if (!image || typeof image !== 'string') {
    return reply({ ok: false, success: false, message: 'No image provided. Please upload a leaf photo and retry.' }, 400)
  }
  const cleanBase64 = image.includes(',') ? image.split(',').pop() || '' : image
  if (!cleanBase64 || cleanBase64.length > 4_000_000) {
    return reply({ ok: false, success: false, message: 'Image is too large. Please choose a smaller photo and retry.' }, 413)
  }
  if (!/^image\/(jpeg|png|webp)$/.test(mimeType)) {
    return reply({ ok: false, success: false, message: 'Unsupported image type. Please upload a JPEG/PNG/WebP photo.' }, 400)
  }
  if (!apiKey || !apiKey.trim()) {
    console.error('diagnose: GEMINI_API_KEY missing')
    return reply({ ok: false, success: false, message: 'AI diagnosis service is not configured. Please contact support or retry later.' }, 503)
  }

  const lang: Lang = body?.language === 'te' ? 'te' : 'en'
  const langHint = lang === 'te'
    ? 'Respond with Telugu text in the _te fields and English in the _en fields.'
    : 'Respond with English text in the _en fields and Telugu in the _te fields.'

  const { cropKeys, diseaseKeys } = await fetchKeys()

  const results = await Promise.all(MODELS.map((m) => callModel(m, cleanBase64, mimeType, cropKeys, diseaseKeys, langHint, apiKey)))

  // Terminal (non-plant / unclear / unsure / low) from the first model that produced a usable answer.
  for (const r of results) {
    if (!r.ok) continue
    const p = r.parsed
    if (p.category === 'unclear') {
      return reply({ ok: false, success: false, category: 'unclear', message: 'ఫోటో స్పష్టంగా లేదు. వెలుతురులో, ఆకు/కాయ దగ్గరగా తీయండి.', message_te: 'ఫోటో స్పష్టంగా లేదు. వెలుతురులో, ఆకు/కాయ దగ్గరగా తీయండి.', message_en: 'Photo is not clear. Take it in good light, close to the leaf or fruit.', seen_te: p.seen_te }, 200)
    }
    if (p.category !== 'plant') {
      return reply({ ok: false, success: false, category: p.category, seen_te: p.seen_te, message: `ఇది పంట కాదు. ఫోటోలో కనిపిస్తున్నది: ${p.seen_te}`, message_te: `ఇది పంట కాదు. ఫోటోలో కనిపిస్తున్నది: ${p.seen_te}`, message_en: `This is not a crop. What is visible: ${p.seen_te}` }, 200)
    }
    if (p.status === 'unsure' || p.confidence === 'low') {
      return reply({ ok: false, success: false, category: 'plant', seen_te: p.seen_te, message: `ఖచ్చితంగా చెప్పలేకపోతున్నాను. ఇంకో ఫోటో తీయండి. ${HELP}`, message_te: `ఖచ్చితంగా చెప్పలేకపోతున్నాను. ఇంకో ఫోటో తీయండి. ${HELP}`, message_en: `Cannot say with certainty. Take another photo. ${HELP}` }, 200)
    }
    break
  }

  const validParsed = results
    .filter((r): r is { ok: true; parsed: any } => r.ok)
    .map((r) => r.parsed)
    .filter((p) => p && p.category === 'plant' && p.status !== 'unsure' && p.confidence !== 'low' && p.category !== 'unclear')

  if (validParsed.length === 0) {
    console.error('diagnose: no valid model result', results)
    return reply({ ok: false, success: false, message: 'సర్వీస్ అందుబాటులో లేదు. కాసేపటి తర్వాత ప్రయత్నించండి.' }, 502)
  }

  const primary = validParsed[0]
  const modelsAgree =
    validParsed.length >= 2 &&
    String(primary.crop_key) === String(validParsed[1].crop_key) &&
    String(primary.disease_key) === String(validParsed[1].disease_key)

  // Medicine lookup only from treatments table, only if approved and models agree and confidence high.
  let medicine: any = null
  if (primary.status === 'problem' && primary.confidence === 'high' && modelsAgree && primary.crop_key && primary.disease_key && primary.crop_key !== 'other' && primary.disease_key !== 'other') {
    try {
      const { data: rows, error: dbErr } = await supabase
        .from('treatments')
        .select('active_ingredient, formulation, dose_per_acre, water_per_acre, max_sprays, days_before_harvest, safety_te, source_url, source_date, approved_by, approved_on')
        .eq('crop_key', primary.crop_key)
        .eq('disease_key', primary.disease_key)
      if (dbErr) {
        console.error('diagnose: treatments lookup error', dbErr)
      } else {
        const approved = (rows ?? []).find((r: any) => r.approved_by && r.approved_on)
        if (approved) {
          medicine = {
            active_ingredient: approved.active_ingredient,
            formulation: approved.formulation,
            dose_per_acre: approved.dose_per_acre,
            water_per_acre: approved.water_per_acre,
            max_sprays: approved.max_sprays,
            days_before_harvest: approved.days_before_harvest,
            safety_te: approved.safety_te,
            source_url: approved.source_url,
            source_date: approved.source_date,
          }
        }
      }
    } catch (err) {
      console.error('diagnose: treatments lookup exception', err)
    }
  }

  return reply({
    ok: true,
    success: true,
    category: primary.category,
    seen_te: primary.seen_te,
    crop_te: primary.crop_te,
    crop_key: primary.crop_key,
    status: primary.status,
    disease_te: primary.status === 'healthy' ? '' : primary.disease_te,
    disease_key: primary.disease_key,
    confidence: primary.confidence,
    symptoms_te: primary.symptoms_te,
    advice_te: primary.advice_te,
    note_te: HELP,
    medicine,
    medicine_message: medicine ? undefined : MEDICINE_FALLBACK,
    models_agree: modelsAgree,
  })
}