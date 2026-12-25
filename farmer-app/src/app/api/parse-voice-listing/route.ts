import { NextRequest, NextResponse } from 'next/server'

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    cropName: { type: 'STRING' },
    quantity: { type: 'NUMBER', nullable: true },
    unit: { type: 'STRING' },
    pricePerUnit: { type: 'NUMBER', nullable: true },
    village: { type: 'STRING' },
    needsClarification: { type: 'BOOLEAN' },
    clarificationTe: { type: 'STRING' },
  },
  required: ['cropName', 'quantity', 'unit', 'pricePerUnit', 'village', 'needsClarification', 'clarificationTe'],
}

const PROMPT = `You are a careful parser for farmer crop listings spoken in Telugu, English, or mixed Tenglish.
Extract:
1. cropName: crop name only (e.g. "టమోటా", "Tomato", "ఉల్లి", "వంకాయ", "జొన్న", etc.).
2. quantity: numeric value (convert Telugu words like "యాభై"->50, "ముప్పై"->30, "ఒక క్వింటాల్"->100). If quintal, convert to kg.
3. unit: "kg" by default.
4. pricePerUnit: price per kg/unit if mentioned.
5. village: village/town name (e.g. "హరే సముద్రం", "Haresamudram").
6. needsClarification: true if any of cropName, quantity, pricePerUnit, or village is missing.
7. clarificationTe: short Telugu note listing missing fields, else "".

Return ONLY valid JSON matching the schema.`

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status })
}

function cleanJsonText(raw: string): string {
  return raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
}

function localFallbackParse(transcript: string) {
  const t = transcript.trim()

  const cropKeywords: Array<{ match: string; name: string }> = [
    { match: 'టమోటా', name: 'టమోటా' },
    { match: 'టమాట', name: 'టమోటా' },
    { match: 'tomato', name: 'టమోటా' },
    { match: 'ఉల్లి', name: 'ఉల్లి' },
    { match: 'onion', name: 'ఉల్లి' },
    { match: 'బంగాళాదుంప', name: 'బంగాళాదుంప' },
    { match: 'potato', name: 'బంగాళాదుంప' },
    { match: 'వంకాయ', name: 'వంకాయ' },
    { match: 'brinjal', name: 'వంకాయ' },
    { match: 'క్యాబేజీ', name: 'క్యాబేజీ' },
    { match: 'cabbage', name: 'క్యాబేజీ' },
    { match: 'బెండకాయ', name: 'బెండకాయ' },
    { match: 'పచ్చి మిర్చి', name: 'పచ్చి మిర్చి' },
    { match: 'మిర్చి', name: 'మిర్చి' },
    { match: 'chilli', name: 'మిర్చి' },
    { match: 'జొన్న', name: 'జొన్న' },
    { match: 'jowar', name: 'జొన్న' },
    { match: 'వరి', name: 'వరి' },
    { match: 'paddy', name: 'వరి' },
    { match: 'మొక్కజొన్న', name: 'మొక్కజొన్న' },
    { match: 'maize', name: 'మొక్కజొన్న' },
    { match: 'వేరుశనగ', name: 'వేరుశనగ' },
    { match: 'పత్తి', name: 'పత్తి' },
    { match: 'అరటి', name: 'అరటి' },
    { match: 'మామిడి', name: 'మామిడి' },
  ]
  const lower = t.toLowerCase()
  const foundCrop = cropKeywords.find((c) => lower.includes(c.match.toLowerCase()))
  const cropName = foundCrop ? foundCrop.name : ''

  let quantity: number | null = null
  const qtyMatch = t.match(/(\d+(?:\.\d+)?)\s*(?:కిలోలు|కిలో|కేజీలు|కేజీ|kg|kgs|క్వింటాల్|క్వింటాళ్లు|quintal)/i)
  if (qtyMatch) {
    quantity = Number(qtyMatch[1])
    if (/క్వింటాల్|quintal/i.test(qtyMatch[0])) {
      quantity = quantity * 100
    }
  }

  let pricePerUnit: number | null = null
  const priceMatch =
    t.match(/(?:కిలోకి|కేజీకి|ధర|రేటు|rs\.?|₹)?\s*(\d+(?:\.\d+)?)\s*(?:రూపాయలు|రూపాయి|రూ\.|rs|rupees)/i) ||
    t.match(/(?:కిలోకి|కేజీకి|ధర|రేటు)\s*(\d+(?:\.\d+)?)/i)
  if (priceMatch) {
    pricePerUnit = Number(priceMatch[1])
  }

  let village = ''
  const villageMatch = t.match(/(?:మా\s*ఊరు|ఊరు|గ్రామం|village)\s+([అ-హA-Za-z\s]+)$/i)
  if (villageMatch && villageMatch[1]) {
    village = villageMatch[1].trim()
  }

  const missing: string[] = []
  if (!cropName) missing.push('పంట')
  if (quantity === null) missing.push('బరువు')
  if (pricePerUnit === null) missing.push('ధర')
  if (!village) missing.push('ఊరు')

  return {
    ok: true,
    success: true,
    source: 'local_fallback',
    cropName,
    quantity,
    unit: 'kg',
    pricePerUnit,
    village,
    needsClarification: missing.length > 0,
    clarificationTe: missing.length > 0 ? `${missing.join(', ')} వివరాలు సరిగ్గా రాలేదు.` : '',
  }
}

async function callGemini(apiKey: string, model: string, transcript: string) {
  const url = `[https://generativelanguage.googleapis.com/v1beta/models/$](https://generativelanguage.googleapis.com/v1beta/models/$){model}:generateContent?key=${encodeURIComponent(apiKey)}`
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      contents: [{ parts: [{ text: `${PROMPT}\n\nTranscript: ${transcript}` }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    }),
  })
}

export async function POST(req: NextRequest) {
  let body: { transcript?: unknown }
  try {
    body = await req.json()
  } catch {
    return reply({ ok: false, success: false, message: 'Invalid request body.' }, 400)
  }

  const transcript = typeof body?.transcript === 'string' ? body.transcript.trim() : ''
  if (!transcript) {
    return reply({ ok: false, success: false, message: 'No transcript provided.' }, 400)
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim()

  if (apiKey) {
    const models = ['gemini-2.5-flash', 'gemini-2.0-flash']
    for (const model of models) {
      try {
        const res = await callGemini(apiKey, model, transcript)
        if (!res.ok) continue

        const data = await res.json()
        const rawText =
          data?.candidates?.[0]?.content?.parts
            ?.filter((p: { thought?: boolean }) => !p.thought)
            .map((p: { text?: string }) => p?.text || '')
            .join('') ?? ''

        if (!rawText) continue
        const parsed = JSON.parse(cleanJsonText(rawText))

        return reply({
          ok: true,
          success: true,
          source: model,
          cropName: String(parsed?.cropName || ''),
          quantity: typeof parsed?.quantity === 'number' ? parsed.quantity : null,
          unit: String(parsed?.unit || 'kg'),
          pricePerUnit: typeof parsed?.pricePerUnit === 'number' ? parsed.pricePerUnit : null,
          village: String(parsed?.village || ''),
          needsClarification: parsed?.needsClarification === true,
          clarificationTe: String(parsed?.clarificationTe || ''),
        })
      } catch {
        // try next model or fallback
      }
    }
  }

  return reply(localFallbackParse(transcript), 200)
}