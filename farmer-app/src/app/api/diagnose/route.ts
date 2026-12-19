import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

type DiagnoseLanguage = 'Telugu' | 'Hindi' | 'English'

type DiagnoseBody = {
  imageBase64?: string
  mimeType?: string
  language?: DiagnoseLanguage
}

const MAX_BASE64_LENGTH = 8 * 1024 * 1024

function buildPrompt(language: DiagnoseLanguage): string {
  const languageInstruction =
    language === 'Telugu'
      ? 'Respond fully in Telugu using Telugu script.'
      : language === 'Hindi'
      ? 'Respond fully in Hindi using Devanagari script.'
      : 'Respond fully in simple English.'

  return `You are an expert agricultural advisor for farmers.

The farmer has uploaded a leaf photo. Inspect only what is actually visible on the leaf in the photo: spots, discoloration, yellowing, wilting, holes, veins, and any pests on the leaf surface.

If the photo is blurry or unclear, do not fabricate a diagnosis. Say clearly that the photo is unclear and what is visible anyway.

Language instruction: ${languageInstruction}

Important: keep the answer practical and in the chosen language, with short headings and bullet points. Do not use markdown symbols like # or *. Do not output raw markdown.

Required structure:
1) What is visible on the leaf
2) Most likely disease / deficiency / pest issue (or why it is unclear)
3) Immediate practical steps & organic/chemical care. Advise confirming with the local agriculture officer, Rythu Bharosa, or a verified expert before spraying any chemical.
4) Prevention for the crop

Use these exact heading labels in the chosen language:
- What is visible on the leaf
- Most likely issue
- Immediate care steps
- Prevention`
}

function buildDemoReply(language: DiagnoseLanguage): string {
  if (language === 'Telugu') {
    return `What is visible on the leaf: డెమో మోడ్ — ఆకుపై తెల్లటి మచ్చలు మరియు కొద్దిగా పసుపు రంగు కనిపిస్తున్నాయి.
Most likely issue: ఆకుమచ్చ తెగులు (డెమో ఫలితం). నిజమైన విశ్లేషణ కోసం API కీ సెట్ చేయండి.
Immediate care steps: సోకిన ఆకులను తీసి దూరంగా పారవేయండి. నీటిని ఆకులపై కాకుండా మట్టి దగ్గర పోయండి. రసాయనం వాడే ముందు స్థానిక వ్యవసాయ అధికారిని సంప్రదించండి.
Prevention: పంట మార్పిడి చేయండి, మొక్కల మధ్య దూరం ఉంచండి, ఆకులను తడిగా ఉంచకండి.
Confidence: 75%`
  }
  if (language === 'Hindi') {
    return `What is visible on the leaf: डेमो मोड — पत्ती पर सफेद धब्बे और हल्का पीलापन दिखाई दे रहा है।
Most likely issue: पत्ती धब्बा रोग (डेमो परिणाम)। वास्तविक विश्लेषण के लिए API कुंजी सेट करें।
Immediate care steps: प्रभावित पत्तियों को हटाकर दूर फेंकें। पानी पत्तियों पर न डालें। कोई भी रसायन छिड़कने से पहले स्थानीय कृषि अधिकारी से सलाह लें।
Prevention: फसल चक्र अपनाएं, पौधों के बीच दूरी रखें और पत्तियों को गीला न रहने दें।
Confidence: 75%`
  }
  return `What is visible on the leaf: Demo mode — small pale spots and slight yellowing are visible on the leaf.
Most likely issue: Early leaf spot (demo result). Set GEMINI_API_KEY for a real AI diagnosis.
Immediate care steps: Remove affected leaves and dispose of them away from the field. Water at the base of the plant. Confirm with a local agriculture officer before spraying any chemical.
Prevention: Rotate crops, keep spacing between plants, and avoid wetting the leaves.
Confidence: 75%`
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as DiagnoseBody | null
    const language: DiagnoseLanguage =
      body?.language === 'Hindi' || body?.language === 'English' ? body.language : 'Telugu'
    const mimeType = typeof body?.mimeType === 'string' && body.mimeType ? body.mimeType : 'image/jpeg'
    const imageBase64 = (body?.imageBase64 || '').replace(/^data:image\/\w+;base64,/, '')

    if (!imageBase64) {
      return NextResponse.json(
        { success: false, message: 'Leaf image is required.' },
        { status: 400 },
      )
    }
    if (imageBase64.length > MAX_BASE64_LENGTH) {
      return NextResponse.json(
        { success: false, message: 'Image is too large. Please choose a smaller photo.' },
        { status: 413 },
      )
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({
        success: true,
        demo: true,
        reply: buildDemoReply(language),
      })
    }

    const model = 'gemini-3.5-flash-lite'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`
    const payload = {
      contents: [
        {
          parts: [
            { text: buildPrompt(language) },
            { inlineData: { mimeType, data: imageBase64 } },
          ],
        },
      ],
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
      const message =
        (data as { error?: { message?: string } } | null)?.error?.message ||
        'Gemini API request failed'
      return NextResponse.json(
        { success: false, status: res.status, message },
        { status: res.status === 429 || res.status === 503 ? res.status : 502 },
      )
    }

    const replyText =
      typeof (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)
        ?.candidates?.[0]?.content?.parts?.[0]?.text === 'string'
        ? ((data as { candidates: Array<{ content: { parts: Array<{ text: string }> } }> }).candidates[0]
            .content.parts[0].text as string)
        : ''

    if (!replyText) {
      return NextResponse.json(
        { success: false, message: 'No advice generated. Please try again.' },
        { status: 502 },
      )
    }

    return NextResponse.json({ success: true, demo: false, reply: replyText })
  } catch (error) {
    console.error('diagnose error:', error)
    return NextResponse.json(
      { success: false, message: 'Failed to analyze the leaf photo. Please try again.' },
      { status: 500 },
    )
  }
}
