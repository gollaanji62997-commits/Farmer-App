import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

type DiagnoseLanguageCode = 'en' | 'hi' | 'te' | 'kn' | 'mr' | 'gu' | 'or' | 'pa' | 'bn' | 'ta'
type DiagnoseBody = {
  imageBase64?: string
  mimeType?: string
  language?: string
  crop?: string
}

type DiagnoseStatus = 'not_a_leaf' | 'unclear' | 'diagnosed'

type Treatment = {
  chemicalName: string
  dosagePerLiter: string
  dosagePerAcre: string
  applicationMethod: string
  organicOption: string
}

type DiagnosisResult = {
  status: DiagnoseStatus
  detectedObject: string
  cropName: string
  diseaseName: string
  confidence: number
  visualProof: string[]
  treatment: Treatment | null
  spokenSummary: string
}

const MAX_BASE64_LENGTH = 8 * 1024 * 1024

const LANGUAGE_NAMES: Record<DiagnoseLanguageCode, string> = {
  en: 'English',
  hi: 'Hindi',
  te: 'Telugu',
  kn: 'Kannada',
  mr: 'Marathi',
  gu: 'Gujarati',
  or: 'Odia',
  pa: 'Punjabi',
  bn: 'Bangla',
  ta: 'Tamil',
}

const LANGUAGE_ALIASES: Record<string, DiagnoseLanguageCode> = {
  english: 'en',
  hindi: 'hi',
  telugu: 'te',
  kannada: 'kn',
  marathi: 'mr',
  gujarati: 'gu',
  odia: 'or',
  odiya: 'or',
  oriya: 'or',
  punjabi: 'pa',
  bangla: 'bn',
  bengali: 'bn',
  tamil: 'ta',
}

function resolveLanguage(input: unknown): DiagnoseLanguageCode {
  if (typeof input !== 'string') return 'te'
  const key = input.trim().toLowerCase()
  if (key in LANGUAGE_NAMES) return key as DiagnoseLanguageCode
  if (key in LANGUAGE_ALIASES) return LANGUAGE_ALIASES[key]
  return 'te'
}

function buildPrompt(language: DiagnoseLanguageCode, crop: string): string {
  const languageName = LANGUAGE_NAMES[language]
  const cropHint =
    crop && crop !== 'Auto-Detect' ? `The farmer selected this crop: ${crop}.` : 'Detect the crop from the leaf if possible.'

  return `You are an expert plant pathologist. Analyze the uploaded photo with strict honesty.

${cropHint}

Write ALL farmer-facing text in ${languageName} (${languageName} script). Keep chemicalName in English technical name (active ingredient + formulation). For diseaseName, write the ${languageName} name first, then the English agricultural name in brackets, for example "టమోటా ఆకుమచ్చ తెగులు (Early Blight)".

STEP 1 - IDENTIFY THE OBJECT FIRST:
- If the photo is NOT a plant leaf (for example: a human/person, face, TV remote, phone, wall, animal, vehicle, food, or any non-plant object), return status "not_a_leaf".
  - detectedObject: short phrase in ${languageName} naming the object, for example "ఇది టీవీ రిమోట్" or "ఇది మనిషి".
  - spokenSummary: a polite sentence in ${languageName} saying what you detected and asking the farmer to scan a real crop leaf.
  - confidence: 0, visualProof: [], treatment: null.
- If there IS a real plant leaf but it is blurry, dark, too far away, or not clearly visible, return status "unclear".
  - detectedObject: short phrase in ${languageName}, for example "ఆకు (అస్పష్టంగా)".
  - spokenSummary: a polite sentence in ${languageName} asking for a close-up daylight photo of one leaf.
  - confidence: below 75, visualProof: [], treatment: null.
- If a real plant leaf is clearly visible, return status "diagnosed".
  - cropName: crop name in ${languageName} (English crop name in brackets).
  - diseaseName: exactly ONE definitive disease, ${languageName} name + English agricultural name in brackets. Never list multiple possible diseases.
  - confidence: number from 75 to 100.
  - visualProof: 2-3 short visible symptoms on that leaf, in ${languageName}.
  - treatment: exact chemicalName (active ingredient + formulation), dosagePerLiter (grams or ml per liter), dosagePerAcre (total liters of water and quantity of product per acre), applicationMethod (when and how to spray, repeat interval), organicOption (one organic option with dosage).
  - spokenSummary: a natural spoken sentence in ${languageName} that says the crop name, the disease name, the exact medicine name, the per-liter dosage, the per-acre dosage, and how and when to spray.

Return ONLY valid JSON with this exact shape:
{
  "status": "not_a_leaf" | "unclear" | "diagnosed",
  "detectedObject": string,
  "cropName": string,
  "diseaseName": string,
  "confidence": number,
  "visualProof": string[],
  "treatment": {
    "chemicalName": string,
    "dosagePerLiter": string,
    "dosagePerAcre": string,
    "applicationMethod": string,
    "organicOption": string
  } | null,
  "spokenSummary": string
}`
}

function fallbackText(language: DiagnoseLanguageCode) {
  const map: Record<DiagnoseLanguageCode, { notLeaf: string; unclear: string; notLeafObject: string; unclearObject: string }> = {
    en: {
      notLeaf: 'This is not a plant leaf. Please scan a real crop leaf.',
      unclear: 'The leaf photo is not clear. Please take a close-up photo of one leaf in daylight.',
      notLeafObject: 'Not a plant leaf',
      unclearObject: 'Leaf (unclear)',
    },
    hi: {
      notLeaf: 'यह पौधे की पत्ती नहीं है। कृपया फसल की असली पत्ती स्कैन करें।',
      unclear: 'पत्ती की फोटो साफ नहीं है। कृपया दिन के उजाले में एक पत्ती की क्लोजअप फोटो लें।',
      notLeafObject: 'यह पौधे की पत्ती नहीं है',
      unclearObject: 'पत्ती (अस्पष्ट)',
    },
    te: {
      notLeaf: 'ఇది మొక్క ఆకు కాదు. దయచేసి పంట ఆకును స్కాన్ చేయండి.',
      unclear: 'ఆకు ఫోటో స్పష్టంగా లేదు. పగటి వెలుతురులో ఒక ఆకు క్లోజప్ ఫోటో తీయండి.',
      notLeafObject: 'ఇది మొక్క ఆకు కాదు',
      unclearObject: 'ఆకు (అస్పష్టంగా)',
    },
    kn: {
      notLeaf: 'ಇದು ಸಸ್ಯದ ಎಲೆ ಅಲ್ಲ. ದಯವಿಟ್ಟು ಬೆಳೆಯ ನಿಜವಾದ ಎಲೆಯನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ.',
      unclear: 'ಎಲೆಯ ಫೋಟೋ ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ. ಹಗಲು ಬೆಳಕಿನಲ್ಲಿ ಒಂದು ಎಲೆಯ ಕ್ಲೋಸಪ್ ಫೋಟೋ ತೆಗೆಯಿರಿ.',
      notLeafObject: 'ಇದು ಸಸ್ಯದ ಎಲೆ ಅಲ್ಲ',
      unclearObject: 'ಎಲೆ (ಅಸ್ಪಷ್ಟ)',
    },
    mr: {
      notLeaf: 'हे वनस्पतीचे पान नाही. कृपया पिकाचे खरे पान स्कॅन करा.',
      unclear: 'पानाचा फोटो स्पष्ट नाही. दिवसाच्या प्रकाशात एका पानाचा क्लोजअप फोटो घ्या.',
      notLeafObject: 'हे वनस्पतीचे पान नाही',
      unclearObject: 'पान (अस्पष्ट)',
    },
    gu: {
      notLeaf: 'આ છોડનું પાંદડું નથી. કૃપા કરીને પાકનું સાચું પાંદડું સ્કેન કરો.',
      unclear: 'પાંદડાનો ફોટો સ્પષ્ટ નથી. દિવસના પ્રકાશમાં એક પાંદડાનો ક્લોઝઅપ ફોટો લો.',
      notLeafObject: 'આ છોડનું પાંદડું નથી',
      unclearObject: 'પાંદડું (અસ્પષ્ટ)',
    },
    or: {
      notLeaf: 'ଏହା ଗଛର ପତ୍ର ନୁହେଁ। ଦୟାକରି ଫସଲର ପ୍ରକୃତ ପତ୍ର ସ୍କାନ କରନ୍ତୁ।',
      unclear: 'ପତ୍ରର ଫଟୋ ସ୍ପଷ୍ଟ ନୁହେଁ। ଦିନର ଆଲୋକରେ ଗୋଟିଏ ପତ୍ରର କ୍ଲୋଜଅପ୍ ଫଟୋ ନିଅନ୍ତୁ।',
      notLeafObject: 'ଏହା ଗଛର ପତ୍ର ନୁହେଁ',
      unclearObject: 'ପତ୍ର (ଅସ୍ପଷ୍ଟ)',
    },
    pa: {
      notLeaf: 'ਇਹ ਪੌਦੇ ਦਾ ਪੱਤਾ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਫ਼ਸਲ ਦਾ ਅਸਲੀ ਪੱਤਾ ਸਕੈਨ ਕਰੋ।',
      unclear: 'ਪੱਤੇ ਦੀ ਫੋਟੋ ਸਾਫ਼ ਨਹੀਂ ਹੈ। ਦਿਨ ਦੀ ਰੌਸ਼ਨੀ ਵਿੱਚ ਇੱਕ ਪੱਤੇ ਦੀ ਕਲੋਜ਼ਅੱਪ ਫੋਟੋ ਲਓ।',
      notLeafObject: 'ਇਹ ਪੌਦੇ ਦਾ ਪੱਤਾ ਨਹੀਂ ਹੈ',
      unclearObject: 'ਪੱਤਾ (ਅਸਪਸ਼ਟ)',
    },
    bn: {
      notLeaf: 'এটি গাছের পাতা নয়। অনুগ্রহ করে ফসলের আসল পাতা স্ক্যান করুন।',
      unclear: 'পাতার ছবি স্পষ্ট নয়। দিনের আলোতে একটি পাতার ক্লোজআপ ছবি তুলুন।',
      notLeafObject: 'এটি গাছের পাতা নয়',
      unclearObject: 'পাতা (অস্পষ্ট)',
    },
    ta: {
      notLeaf: 'இது தாவர இலை அல்ல. தயவுசெய்து பயிரின் உண்மையான இலையை ஸ்கேன் செய்யவும்.',
      unclear: 'இலையின் புகைப்படம் தெளிவாக இல்லை. பகல் வெளிச்சத்தில் ஒரு இலையின் க்ளோஸ்அப் புகைப்படம் எடுக்கவும்.',
      notLeafObject: 'இது தாவர இலை அல்ல',
      unclearObject: 'இலை (தெளிவற்றது)',
    },
  }
  return map[language]
}

function buildDemoReply(language: DiagnoseLanguageCode): DiagnosisResult {
  const isTe = language === 'te'
  const isHi = language === 'hi'
  const cropName = isTe ? 'టమోటా (Tomato)' : isHi ? 'टमाटर (Tomato)' : 'Tomato'
  const diseaseName = isTe
    ? 'ఆకుమచ్చ తెగులు (Early Blight)'
    : isHi
    ? 'पत्ती धब्बा रोग (Early Blight)'
    : 'Early Blight'
  const visualProof = isTe
    ? ['ఆకుపై చిన్న తెల్లటి మచ్చలు', 'ఆకు అంచుల్లో పసుపు రంగు']
    : isHi
    ? ['पत्ती पर छोटे सफेद धब्बे', 'पत्ती किनारों पर पीलापन']
    : ['Small pale spots on the leaf', 'Yellowing at leaf edges']
  const treatment: Treatment = {
    chemicalName: 'Mancozeb 75% WP',
    dosagePerLiter: '2.5 g / liter',
    dosagePerAcre: '500 g in 200 L water / acre',
    applicationMethod: 'Spray every 7-10 days in early morning or evening.',
    organicOption: 'Neem oil 5 ml/L spray weekly.',
  }
  const spokenSummary = isTe
    ? 'పంట టమోటా. తెగులు ఆకుమచ్చ తెగులు. మందు మాంకోజెబ్ 75 శాతం డబ్ల్యూపీ. లీటరుకు 2.5 గ్రాములు కలపండి. ఎకరానికి 200 లీటర్ల నీటిలో 500 గ్రాములు వాడండి. ఉదయం లేదా సాయంత్రం 7 నుండి 10 రోజులకు ఒకసారి పిచికారీ చేయండి.'
    : isHi
    ? 'फसल टमाटर है। रोग पत्ती धब्बा रोग है। दवा मैंकोजेब 75 प्रतिशत डब्ल्यूपी है। प्रति लीटर 2.5 ग्राम मिलाएं। प्रति एकड़ 200 लीटर पानी में 500 ग्राम डालें। सुबह या शाम 7 से 10 दिन में एक बार छिड़काव करें।'
    : 'Crop is Tomato. Disease is Early Blight. Medicine is Mancozeb 75% WP. Mix 2.5 grams per liter. Use 500 grams in 200 liters of water per acre. Spray every 7 to 10 days in the morning or evening.'

  return {
    status: 'diagnosed',
    detectedObject: isTe ? 'టమోటా ఆకు' : isHi ? 'टमाटर की पत्ती' : 'Tomato leaf',
    cropName,
    diseaseName,
    confidence: 82,
    visualProof,
    treatment,
    spokenSummary,
  }
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function normalizeTreatment(value: unknown): Treatment | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  const treatment: Treatment = {
    chemicalName: asString(raw.chemicalName),
    dosagePerLiter: asString(raw.dosagePerLiter),
    dosagePerAcre: asString(raw.dosagePerAcre),
    applicationMethod: asString(raw.applicationMethod),
    organicOption: asString(raw.organicOption),
  }
  if (!treatment.chemicalName || !treatment.dosagePerLiter || !treatment.dosagePerAcre) return null
  return treatment
}

function normalizeResult(parsed: Record<string, unknown>, language: DiagnoseLanguageCode): DiagnosisResult {
  const fallback = fallbackText(language)
  const rawStatus = asString(parsed.status).toLowerCase()
  const confidenceRaw = typeof parsed.confidence === 'number' ? parsed.confidence : Number(parsed.confidence)
  const confidence = Number.isFinite(confidenceRaw) ? Math.max(0, Math.min(100, Math.round(confidenceRaw))) : 0
  const treatment = normalizeTreatment(parsed.treatment ?? parsed.prescription)
  const visualProof = Array.isArray(parsed.visualProof)
    ? parsed.visualProof.map((item) => asString(item)).filter(Boolean).slice(0, 3)
    : []

  let status: DiagnoseStatus
  if (rawStatus === 'not_a_leaf') {
    status = 'not_a_leaf'
  } else if (rawStatus === 'diagnosed' && confidence >= 75 && treatment && asString(parsed.diseaseName)) {
    status = 'diagnosed'
  } else {
    status = 'unclear'
  }

  if (status === 'not_a_leaf') {
    const detectedObject = asString(parsed.detectedObject, fallback.notLeafObject)
    return {
      status,
      detectedObject,
      cropName: '',
      diseaseName: '',
      confidence: 0,
      visualProof: [],
      treatment: null,
      spokenSummary: asString(parsed.spokenSummary, `${detectedObject}. ${fallback.notLeaf}`),
    }
  }

  if (status === 'unclear') {
    const detectedObject = asString(parsed.detectedObject, fallback.unclearObject)
    return {
      status,
      detectedObject,
      cropName: asString(parsed.cropName),
      diseaseName: '',
      confidence: confidence < 75 ? confidence : 0,
      visualProof: [],
      treatment: null,
      spokenSummary: asString(parsed.spokenSummary, fallback.unclear),
    }
  }

  return {
    status,
    detectedObject: asString(parsed.detectedObject, asString(parsed.cropName, 'Leaf')),
    cropName: asString(parsed.cropName, 'Crop'),
    diseaseName: asString(parsed.diseaseName),
    confidence,
    visualProof: visualProof.length ? visualProof : [asString(parsed.diseaseName)],
    treatment,
    spokenSummary: asString(parsed.spokenSummary, `${asString(parsed.cropName)}. ${asString(parsed.diseaseName)}.`),
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as DiagnoseBody | null
    const language = resolveLanguage(body?.language)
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
      return NextResponse.json(
        { success: false, status: res.status, message },
        { status: res.status === 429 || res.status === 503 ? res.status : 502 },
      )
    }

    const replyText =
      typeof (data as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)?.candidates?.[0]
        ?.content?.parts?.[0]?.text === 'string'
        ? ((data as { candidates: Array<{ content: { parts: Array<{ text: string }> } }> }).candidates[0].content.parts[0]
            .text as string)
        : ''

    if (!replyText) {
      return NextResponse.json({ success: false, message: 'No advice generated. Please try again.' }, { status: 502 })
    }

    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(replyText)
    } catch {
      return NextResponse.json({ success: false, message: 'Could not parse diagnosis. Please try again.' }, { status: 502 })
    }

    const result = normalizeResult(parsed, language)
    return NextResponse.json({ success: true, demo: false, ...result })
  } catch (error) {
    console.error('diagnose error:', error)
    return NextResponse.json({ success: false, message: 'Failed to analyze the leaf photo. Please try again.' }, { status: 500 })
  }
}
