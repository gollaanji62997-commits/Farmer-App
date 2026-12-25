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

The transcript may contain slow speech, pauses, filler words ("ఆ...", "అంటే...", "ఉమ్", "um", "ah"), repeated words, and Telugu number words.

Rules:
1. Extract only what is clearly stated. Never guess.
2. cropName: the crop name only. Do not put village, number, or unit into cropName. If not clearly mentioned, use "".
3. quantity: numeric quantity in the stated unit. Convert Telugu number words to numbers ("యాభై" -> 50, "ముప్పై" -> 30, "ఒక క్వింటాల్" -> 100 kg). If the unit is quintal, convert to kg (1 quintal = 100 kg). If not clearly mentioned, use null.
4. unit: "kg" by default, or the stated unit.
5. pricePerUnit: price per unit if clearly mentioned. If not, use null.
6. village: village/place name only if clearly mentioned. If not, use "".
7. needsClarification: true if any important field is missing or unclear.
8. clarificationTe: short Telugu message listing missing/unclear fields, else "".

Anti-mismatch: never substitute a different crop (tomato must not become chilli). Never put a village name into cropName. If unsure, use null or "".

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

async function callGemini(apiKey: string, model: string, transcript: string) {
  const url = `[https://generativelanguage.googleapis.com/v1beta/models/$](https://generativelanguage.googleapis.com/v1beta/models/$){model}:generateContent?key=${encodeURIComponent(apiKey)}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(8500),
    body: JSON.stringify({
      contents: [{ parts: [{ text: `${PROMPT}\n\nTranscript: ${transcript}` }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    }),
  })
  return res
}

export async function POST(req: NextRequest) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim()
  if (!apiKey) {
    return reply(
      { ok: false, success: false, message: 'GEMINI_API_KEY is missing in Vercel Environment Variables.' },
      503,
    )
  }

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

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash']
  let lastError = 'Voice parsing failed. Please retry.'

  for (const model of models) {
    try {
      const res = await callGemini(apiKey, model, transcript)
      if (!res.ok) {
        const errText = await res.text().catch(() => '')
        console.error(`[parse-voice-listing] ${model} HTTP ${res.status}:`, errText.slice(0, 200))
        lastError = `Gemini ${res.status}: ${errText.slice(0, 120)}`
        continue
      }

      const data = await res.json()
      const rawText =
        data?.candidates?.[0]?.content?.parts
          ?.filter((p: { thought?: boolean }) => !p.thought)
          .map((p: { text?: string }) => p?.text || '')
          .join('') ?? ''

      if (!rawText) {
        lastError = 'Empty response from AI.'
        continue
      }

      const parsed = JSON.parse(cleanJsonText(rawText))

      return reply({
        ok: true,
        success: true,
        cropName: String(parsed?.cropName || ''),
        quantity: typeof parsed?.quantity === 'number' ? parsed.quantity : null,
        unit: String(parsed?.unit || 'kg'),
        pricePerUnit: typeof parsed?.pricePerUnit === 'number' ? parsed.pricePerUnit : null,
        village: String(parsed?.village || ''),
        needsClarification: parsed?.needsClarification === true,
        clarificationTe: String(parsed?.clarificationTe || ''),
      })
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err)
      console.error(`[parse-voice-listing] ${model} exception:`, lastError)
    }
  }

  return reply({ ok: false, success: false, message: lastError }, 502)
}