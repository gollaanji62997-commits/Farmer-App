/** @jest-environment node */
import { POST } from '../route'

let mockTreatmentRows: any[] = []

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => {
        const obj: any = {}
        obj.eq = () => obj
        obj.then = (cb: any) => Promise.resolve({ data: mockTreatmentRows, error: null }).then(cb)
        return obj
      },
    }),
  },
}))

function geminiResponse(obj: any) {
  return {
    ok: true,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }],
    }),
    text: async () => '',
  }
}

function makeReq(body: any) {
  return new Request('http://localhost/api/diagnose', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }) as any
}

const baseImage = 'a'.repeat(100)

beforeEach(() => {
  mockTreatmentRows = []
  process.env.GEMINI_API_KEY = 'test-key'
  ;(global as any).fetch = jest.fn()
})

describe('diagnose route', () => {
  it('fan photo -> not a plant', async () => {
    ;(global.fetch as jest.Mock)
      .mockResolvedValueOnce(geminiResponse({ category: 'object', seen_te: 'ఫ్యాన్', crop_te: '', crop_key: 'other', status: 'unsure', disease_te: '', disease_key: 'other', confidence: 'low', symptoms_te: '', advice_te: '' }))
      .mockResolvedValueOnce(geminiResponse({ category: 'object', seen_te: 'ఫ్యాన్', crop_te: '', crop_key: 'other', status: 'unsure', disease_te: '', disease_key: 'other', confidence: 'low', symptoms_te: '', advice_te: '' }))
    const res = await POST(makeReq({ imageBase64: baseImage, mimeType: 'image/jpeg' }))
    const data = await res.json()
    expect(data.ok).toBe(false)
    expect(String(data.message || data.message_te)).toContain('పంట కాదు')
  })

  it('person photo -> not a plant', async () => {
    const person = { category: 'person', seen_te: 'వ్యక్తి', crop_te: '', crop_key: 'other', status: 'unsure', disease_te: '', disease_key: 'other', confidence: 'low', symptoms_te: '', advice_te: '' }
    ;(global.fetch as jest.Mock).mockResolvedValue(geminiResponse(person))
    const res = await POST(makeReq({ imageBase64: baseImage, mimeType: 'image/jpeg' }))
    const data = await res.json()
    expect(data.ok).toBe(false)
    expect(String(data.message || data.message_te)).toContain('పంట కాదు')
  })

  it('blurry photo -> unclear', async () => {
    const unclear = { category: 'unclear', seen_te: 'అస్పష్టం', crop_te: '', crop_key: 'other', status: 'unsure', disease_te: '', disease_key: 'other', confidence: 'low', symptoms_te: '', advice_te: '' }
    ;(global.fetch as jest.Mock).mockResolvedValue(geminiResponse(unclear))
    const res = await POST(makeReq({ imageBase64: baseImage, mimeType: 'image/jpeg' }))
    const data = await res.json()
    expect(data.ok).toBe(false)
    expect(String(data.message || data.message_te)).toContain('స్పష్టంగా లేదు')
  })

  it('healthy plant -> ok', async () => {
    const healthy = { category: 'plant', seen_te: 'టమోటా మొక్క', crop_te: 'టమోటా', crop_key: 'tomato', status: 'healthy', disease_te: '', disease_key: 'other', confidence: 'high', symptoms_te: '', advice_te: 'నీరు సరిగా ఇవ్వండి' }
    ;(global.fetch as jest.Mock).mockResolvedValue(geminiResponse(healthy))
    const res = await POST(makeReq({ imageBase64: baseImage, mimeType: 'image/jpeg' }))
    const data = await res.json()
    expect(data.ok).toBe(true)
    expect(data.status).toBe('healthy')
  })

  it('unapproved row -> no medicine', async () => {
    mockTreatmentRows = [{ crop_key: 'tomato', disease_key: 'early_blight', active_ingredient: 'X', approved_by: null, approved_on: null }]
    const d = { category: 'plant', seen_te: 'టమోటా', crop_te: 'టమోటా', crop_key: 'tomato', status: 'problem', disease_te: 'ఎర్లీ బ్లైట్', disease_key: 'early_blight', confidence: 'high', symptoms_te: 'మచ్చలు', advice_te: 'కత్తిరించండి' }
    ;(global.fetch as jest.Mock).mockResolvedValue(geminiResponse(d))
    const res = await POST(makeReq({ imageBase64: baseImage, mimeType: 'image/jpeg' }))
    const data = await res.json()
    expect(data.ok).toBe(true)
    expect(data.medicine).toBeNull()
    expect(String(data.medicine_message)).toContain('వ్యవసాయ అధికారిని')
  })

  it('models disagreeing -> no medicine', async () => {
    mockTreatmentRows = [{ crop_key: 'tomato', disease_key: 'early_blight', active_ingredient: 'X', approved_by: 'officer', approved_on: '2024-01-01T00:00:00Z' }]
    const d1 = { category: 'plant', seen_te: 'టమోటా', crop_te: 'టమోటా', crop_key: 'tomato', status: 'problem', disease_te: 'ఎర్లీ బ్లైట్', disease_key: 'early_blight', confidence: 'high', symptoms_te: 'మచ్చలు', advice_te: 'కత్తిరించండి' }
    const d2 = { category: 'plant', seen_te: 'మిర్చి', crop_te: 'మిర్చి', crop_key: 'chilli', status: 'problem', disease_te: 'ఎర్లీ బ్లైట్', disease_key: 'early_blight', confidence: 'high', symptoms_te: 'మచ్చలు', advice_te: 'కత్తిరించండి' }
    ;(global.fetch as jest.Mock)
      .mockResolvedValueOnce(geminiResponse(d1))
      .mockResolvedValueOnce(geminiResponse(d2))
    const res = await POST(makeReq({ imageBase64: baseImage, mimeType: 'image/jpeg' }))
    const data = await res.json()
    expect(data.ok).toBe(true)
    expect(data.medicine).toBeNull()
  })

  it('API failure -> 502', async () => {
    ;(global.fetch as jest.Mock).mockRejectedValue(new Error('network'))
    const res = await POST(makeReq({ imageBase64: baseImage, mimeType: 'image/jpeg' }))
    const data = await res.json()
    expect(res.status).toBe(502)
    expect(data.ok).toBe(false)
  })
})