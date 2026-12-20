import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

type ParseBody = {
  text?: string
  language?: string
}

type ParsedListing = {
  cropName: string
  quantity: number
  unit: 'kg' | 'quintal' | 'bags' | 'tons'
  expectedPricePerKg: number
  harvestDate?: string
}

const UNITS = new Set(['kg', 'quintal', 'bags', 'tons'])

function toNumber(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

function sanitize(parsed: any): ParsedListing {
  const unitRaw = typeof parsed?.unit === 'string' ? parsed.unit.toLowerCase() : 'kg'
  const unit = UNITS.has(unitRaw) ? (unitRaw as ParsedListing['unit']) : 'kg'
  return {
    cropName: typeof parsed?.cropName === 'string' ? parsed.cropName.trim() : '',
    quantity: toNumber(parsed?.quantity),
    unit,
    expectedPricePerKg: toNumber(parsed?.expectedPricePerKg),
    harvestDate: typeof parsed?.harvestDate === 'string' && parsed.harvestDate.trim() ? parsed.harvestDate.trim() : undefined,
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as ParseBody | null
    const text = typeof body?.text === 'string' ? body.text.trim() : ''
    if (!text) {
      return NextResponse.json({ success: false, message: 'Text is required.' }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      // Lightweight fallback: very rough parse.
      return NextResponse.json({
        success: true,
        demo: true,
        data: {
          cropName: text.split(' ')[0] || '',
          quantity: 0,
          unit: 'kg',
          expectedPricePerKg: 0,
        } as ParsedListing,
      })
    }

    const model = 'gemini-3.5-flash-lite'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const prompt = `Extract crop listing details from the spoken text. Return only JSON with fields:
- cropName (string)
- quantity (number)
- unit ("kg" | "quintal" | "bags" | "tons")
- expectedPricePerKg (number)
- harvestDate (optional string, ISO date if mentioned)

Spoken text: ${text}`

    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    })
    const data = await res.json().catch(() => null)
    if (!res.ok) {
      const msg = (data as { error?: { message?: string } } | null)?.error?.message || 'Gemini API request failed'
      return NextResponse.json({ success: false, status: res.status, message: msg }, { status: 502 })
    }

    const replyText =
      typeof (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)?.candidates?.[0]
        ?.content?.parts?.[0]?.text === 'string'
        ? ((data as { candidates: Array<{ content: { parts: Array<{ text: string }> } }> }).candidates[0].content.parts[0]
            .text as string)
        : ''

    if (!replyText) {
      return NextResponse.json({ success: false, message: 'No data generated.' }, { status: 502 })
    }

    let parsed: any
    try {
      parsed = JSON.parse(replyText)
    } catch {
      return NextResponse.json({ success: false, message: 'Could not parse listing.' }, { status: 502 })
    }

    return NextResponse.json({ success: true, demo: false, data: sanitize(parsed) })
  } catch (error) {
    console.error('parse-crop-listing error:', error)
    return NextResponse.json({ success: false, message: 'Failed to parse listing.' }, { status: 500 })
  }
}
