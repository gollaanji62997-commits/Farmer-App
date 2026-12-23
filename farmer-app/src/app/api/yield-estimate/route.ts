import { NextRequest, NextResponse } from 'next/server'

type Lang = 'te' | 'en'

type YieldRequest = {
  crop?: string
  variety?: string
  areaAcres?: number
  soilType?: string
  irrigation?: string
  cropStage?: string
  healthStatus?: string
  expectedPricePerKg?: number
  language?: Lang
}

type Baseline = { low: number; mid: number; high: number }

const BASELINES_KG_PER_ACRE: Record<string, Baseline> = {
  Tomato: { low: 8000, mid: 15000, high: 22000 },
  Onion: { low: 7000, mid: 12000, high: 16000 },
  Chilli: { low: 1200, mid: 2200, high: 3200 },
  Paddy: { low: 1800, mid: 2800, high: 3800 },
  Jowar: { low: 1000, mid: 1700, high: 2400 },
  Cotton: { low: 700, mid: 1100, high: 1600 },
  Groundnut: { low: 900, mid: 1400, high: 1900 },
  Potato: { low: 7000, mid: 11000, high: 15000 },
  Maize: { low: 1800, mid: 2800, high: 3800 },
}

const SOIL_MULT: Record<string, number> = {
  'Red Soil': 0.9,
  'Black Soil': 1.1,
  'Sandy': 0.85,
  'Loamy': 1.05,
}

const IRRIGATION_MULT: Record<string, number> = {
  'Drip': 1.15,
  'Borewell': 1.05,
  'Canal': 1.0,
  'Rainfed': 0.85,
}

const HEALTH_MULT: Record<string, number> = {
  'Healthy': 1.0,
  'Minor Stress': 0.9,
  'Pest/Disease': 0.75,
}

function computeBaseline(req: YieldRequest) {
  const crop = req.crop || 'Tomato'
  const base = BASELINES_KG_PER_ACRE[crop] || BASELINES_KG_PER_ACRE.Tomato
  const area = Math.max(0.1, Number(req.areaAcres) || 1)
  const soilM = SOIL_MULT[req.soilType || 'Loamy'] ?? 1.0
  const irrM = IRRIGATION_MULT[req.irrigation || 'Canal'] ?? 1.0
  const healthM = HEALTH_MULT[req.healthStatus || 'Healthy'] ?? 1.0
  const combined = soilM * irrM * healthM

  const yieldKg = {
    low: Math.round(base.low * area * combined * 0.9),
    mid: Math.round(base.mid * area * combined),
    high: Math.round(base.high * area * combined * 1.1),
  }
  const yieldQuintals = {
    low: Math.round((yieldKg.low / 100) * 10) / 10,
    mid: Math.round((yieldKg.mid / 100) * 10) / 10,
    high: Math.round((yieldKg.high / 100) * 10) / 10,
  }
  const price = Math.max(1, Number(req.expectedPricePerKg) || 20)
  const revenueInr = {
    low: Math.round(yieldKg.low * price),
    mid: Math.round(yieldKg.mid * price),
    high: Math.round(yieldKg.high * price),
  }
  return { crop, yieldKg, yieldQuintals, revenueInr }
}

function stripFences(text: string): string {
  return text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
}

export async function POST(req: NextRequest) {
  let body: YieldRequest
  try {
    body = (await req.json()) as YieldRequest
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const lang: Lang = body.language === 'te' ? 'te' : 'en'
  const baseline = computeBaseline(body)
  const price = Math.max(1, Number(body.expectedPricePerKg) || 20)

  const defaultResult = {
    crop: baseline.crop,
    areaAcres: Number(body.areaAcres) || 1,
    yieldKg: baseline.yieldKg,
    yieldQuintals: baseline.yieldQuintals,
    revenueInr: baseline.revenueInr,
    confidenceNote_te: 'ఇది అంచనా మాత్రమే. వాతావరణం, నేల సారం, నిర్వహణ ఆధారంగా నిజమైన దిగుబడి మారవచ్చు.',
    confidenceNote_en: 'This is an estimate only. Actual yield varies with weather, soil fertility, and management.',
    riskFactors_te: 'నీటి కొరత, తెగులు/వ్యాధులు, నేల సారం తక్కువ.',
    riskFactors_en: 'Water shortage, pests/diseases, low soil fertility.',
    tips_te: '1) సమతుల్య ఎరువులు వాడండి. 2) సమయానికి నీరు అందించండి. 3) తెగులు నివారణకు పంట తనిఖీ చేయండి.',
    tips_en: '1) Use balanced fertilizers. 2) Provide timely irrigation. 3) Scout crops regularly for pests.',
    source: 'agronomic_baseline',
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || !apiKey.trim()) {
    console.error('yield-estimate: GEMINI_API_KEY is not configured; returning baseline estimate')
    return NextResponse.json(defaultResult)
  }

  const prompt = `You are an agronomist. Given crop=${baseline.crop}, area=${body.areaAcres} acres, soil=${body.soilType}, irrigation=${body.irrigation}, health=${body.healthStatus}, expected price=${price} INR/kg, and baseline yield range kg low=${baseline.yieldKg.low} mid=${baseline.yieldKg.mid} high=${baseline.yieldKg.high}. Refine the explanation. Return ONLY valid JSON with keys: confidenceNote_te, confidenceNote_en, riskFactors_te, riskFactors_en, tips_te, tips_en. Keep tips to 3 actionable items. Do not change numbers.`

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
        }),
      },
    )
    if (!res.ok) {
      console.error('yield-estimate: Gemini HTTP error', res.status)
      throw new Error('gemini failed')
    }
    const json = await res.json()
    const rawText =
      json?.candidates?.[0]?.content?.parts?.[0]?.text ??
      json?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).join('') ??
      ''
    const parsed = JSON.parse(stripFences(String(rawText)))
    return NextResponse.json({
      ...defaultResult,
      confidenceNote_te: parsed.confidenceNote_te || defaultResult.confidenceNote_te,
      confidenceNote_en: parsed.confidenceNote_en || defaultResult.confidenceNote_en,
      riskFactors_te: parsed.riskFactors_te || defaultResult.riskFactors_te,
      riskFactors_en: parsed.riskFactors_en || defaultResult.riskFactors_en,
      tips_te: parsed.tips_te || defaultResult.tips_te,
      tips_en: parsed.tips_en || defaultResult.tips_en,
      source: 'gemini',
    })
  } catch (err) {
    console.error('yield-estimate: Gemini call failed', err)
    return NextResponse.json(defaultResult)
  }
}