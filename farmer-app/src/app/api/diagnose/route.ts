import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

type DiagnoseLanguage = 'Telugu' | 'Hindi' | 'English'
type DiagnoseBody = {
  imageBase64?: string
  mimeType?: string
  language?: DiagnoseLanguage
  crop?: string
}

const MAX_BASE64_LENGTH = 8 * 1024 * 1024

const CROPS = ['Auto-Detect', 'Tomato', 'Chilli', 'Onion', 'Jowar', 'Cotton', 'Paddy']

function buildPrompt(language: DiagnoseLanguage, crop: string): string {
  const languageInstruction =
    language === 'Telugu'
      ? 'Write diseaseName and visualProof in Telugu script, but keep chemicalName in English technical name.'
      : language === 'Hindi'
      ? 'Write diseaseName and visualProof in Hindi (Devanagari), but keep chemicalName in English technical name.'
      : 'Write in simple English.'

  const cropHint =
    crop && crop !== 'Auto-Detect' ? `The selected crop is ${crop}.` : 'Detect the crop from the leaf if possible.'

  return `You are an expert plant pathologist. Analyze the uploaded leaf photo.

${cropHint}

${languageInstruction}

STRICT RULES:
- If the image is not a plant leaf, or is too dark, blurry, or confidence < 75%, return status "unclear" and do not guess a disease.
- Never hallucinate a disease on a bad or non-leaf photo.
- If a real leaf disease is found, return exactly ONE definitive disease.

Return ONLY valid JSON with this shape:
{
  "status": "clear" | "unclear",
  "cropName": string,
  "diseaseName": string,
  "confidence": number,
  "visualProof": string[],
  "prescription": {
    "chemicalName": string,
    "dosagePerLiter": string,
    "dosagePerAcre": string,
    "applicationMethod": string,
    "organicOption": string
  } | null
}

For unclear: set diseaseName to a short message telling the user to retake a close-up daylight photo of a single leaf, visualProof to [], prescription to null, confidence to a number < 75.

For clear: visualProof must have 2-3 visible symptoms on that leaf. prescription must include exact technical active ingredient + formulation, dosage per liter, dosage per acre, timing/repeat interval, and one organic option.`
}

function buildDemoReply(language: DiagnoseLanguage) {
  return {
    status: 'clear' as const,
    cropName: 'Tomato',
    diseaseName: language === 'Telugu' ? 'ఆకుమచ్చ తెగులు (Demo)' : language === 'Hindi' ? 'पत्ती धब्बा रोग (Demo)' : 'Early leaf spot (Demo)',
    confidence: 78,
    visualProof: [
      language === 'Telugu' ? 'ఆకుపై చిన్న తెల్లటి మచ్చలు' : language === 'Hindi' ? 'पत्ती पर छोटे सफेद धब्बे' : 'Small pale spots on the leaf',
      language === 'Telugu' ? 'ఆకు అంచుల్లో పసుపు రంగు' : language === 'Hindi' ? 'पत्ती किनारों पर पीलापन' : 'Yellowing at leaf edges',
    ],
    prescription: {
      chemicalName: 'Mancozeb 75% WP',
      dosagePerLiter: '2.5 g / liter',
      dosagePerAcre: '500 g in 200L water / acre',
      applicationMethod: 'Spray every 7-10 days in early morning or evening.',
      organicOption: 'Neem oil 5 ml/L spray weekly.',
    },
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as DiagnoseBody | null
    const language: DiagnoseLanguage =
      body?.language === 'Hindi' || body?.language === 'English' ? body.language : 'Telugu'
    const mimeType = typeof body?.mimeType === 'string' && body.mimeType ? body.mimeType : 'image/jpeg'
    const imageBase64 = (body?.imageBase64 || '').replace(/^data:image\/\w+;base64,/, '')
    const crop = typeof body?.crop === 'string' && body.crop ? body.crop : 'Auto-Detect'

    if (!imageBase64) {
      return NextResponse.json({ success: false, message: 'Leaf image is required.' }, { status: 400 })
    }
    if (imageBase64.length > MAX_BASE64_LENGTH) {
      return NextResponse.json({ success: false, message: 'Image is too large. Please choose a smaller photo.' }, { status: 413 })
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ success: true, demo: true, ...buildDemoReply(language) })
    }

    const model = 'gemini-3.5-flash-lite'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const payload = {
      contents: [{ parts: [{ text: buildPrompt(language, crop) }, { inlineData: { mimeType, data: imageBase64 } }] }],
      generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
    }

    const callGemini = async () => {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        cache: 'no-store',
      })
      const data = await res.json().catch(() => null)
      return { res, data }
    }

    let { res, data } = await callGemini()
    if (!res.ok && (res.status === 429 || res.status === 503)) {
      await new Promise((resolve) => setTimeout(resolve, 1200))
      const retry = await callGemini()
      res = retry.res
      data = retry.data
    }

    if (!res.ok) {
      const message = (data as { error?: { message?: string } } | null)?.error?.message || 'Gemini API request failed'
      return NextResponse.json({ success: false, status: res.status, message }, { status: res.status === 429 || res.status === 503 ? res.status : 502 })
    }

    const replyText =
      typeof (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)?.candidates?.[0]?.content?.parts?.[0]?.text === 'string'
        ? ((data as { candidates: Array<{ content: { parts: Array<{ text: string }> } }> }).candidates[0].content.parts[0].text as string)
        : ''

    if (!replyText) {
      return NextResponse.json({ success: false, message: 'No advice generated. Please try again.' }, { status: 502 })
    }

    let parsed: any
    try {
      parsed = JSON.parse(replyText)
    } catch {
      return NextResponse.json({ success: false, message: 'Could not parse diagnosis. Please try again.' }, { status: 502 })
    }

    // Enforce honesty gate.
    const confidence = typeof parsed.confidence === 'number' ? parsed.confidence : 0
    if (parsed.status !== 'clear' || confidence < 75) {
      parsed.status = 'unclear'
      parsed.prescription = null
      if (!parsed.diseaseName) {
        parsed.diseaseName =
          language === 'Telugu'
            ? 'ఫోటో స్పష్టంగా లేదు. ఒకే ఆకు క్లోజప్ పగటి ఫోటో తీయండి.'
            : language === 'Hindi'
            ? 'फोटो स्पष्ट नहीं है। एक पत्ती का क्लोजअप दिन की फोटो लें।'
            : 'Photo is unclear. Retake a close-up daylight photo of a single leaf.'
      }
    }

    return NextResponse.json({ success: true, demo: false, ...parsed })
  } catch (error) {
    console.error('diagnose error:', error)
    return NextResponse.json({ success: false, message: 'Failed to analyze the leaf photo. Please try again.' }, { status: 500 })
  }
}