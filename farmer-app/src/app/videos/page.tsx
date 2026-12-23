'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Volume2,
  Bookmark,
  Flag,
  X,
  Search,
} from 'lucide-react'

type Lang = 'te' | 'en'

type Video = {
  id: string
  titleTe: string
  titleEn: string
  category: string
  language: 'te' | 'en'
  duration: string
  searchQuery: string
  keyPointsTe: string[]
  keyPointsEn: string[]
  safety: boolean
}

const VIDEOS: Video[] = [
  { id: 'v1', titleTe: 'డ్రిప్ ఇరిగేషన్ సెటప్ & నీటి ఆదా', titleEn: 'Drip Irrigation Setup & Water Saving', category: 'drip', language: 'te', duration: '06:15', searchQuery: 'drip irrigation setup water saving farming telugu', keyPointsTe: ['పైపులు సరిగ్గా అమర్చండి.', 'నీటి ఒత్తిడి తనిఖీ చేయండి.', 'ఫిల్టర్ శుభ్రంగా ఉంచండి.'], keyPointsEn: ['Install pipes correctly.', 'Check water pressure.', 'Keep filter clean.'], safety: false },
  { id: 'v2', titleTe: 'సురక్షిత పురుగుమందు మిశ్రణం & రక్షణ గేర్', titleEn: 'Safe Pesticide Mixing & Protective Gear', category: 'pest', language: 'te', duration: '07:30', searchQuery: 'safe pesticide mixing protective gear farmer', keyPointsTe: ['మాస్క్ & గ్లోవ్స్ ధరించండి.', 'చిన్న ప్రాంతంలో పరీక్షించండి.', 'లేబుల్ డోసేజ్ పాటించండి.'], keyPointsEn: ['Wear mask & gloves.', 'Test on small patch first.', 'Follow label dosage.'], safety: true },
  { id: 'v3', titleTe: 'నీమ్ ఆయిల్ స్ప్రే తయారీ', titleEn: 'Organic Neem Oil Spray Preparation', category: 'organic', language: 'te', duration: '05:45', searchQuery: 'neem oil spray preparation organic farming', keyPointsTe: ['నీమ్ ఆయిల్ 5ml/liter కలపండి.', 'సాయంత్రం స్ప్రే చేయండి.', 'ఆకుల అడుగు భాగం స్ప్రే చేయండి.'], keyPointsEn: ['Mix neem oil 5ml/liter.', 'Spray in evening.', 'Spray underside of leaves.'], safety: false },
  { id: 'v4', titleTe: 'టమోటా లీఫ్ కర్ల్ & బ్లైట్ గుర్తింపు', titleEn: 'Tomato Leaf Curl & Blight Early Identification', category: 'tomato', language: 'te', duration: '08:10', searchQuery: 'tomato leaf curl blight identification', keyPointsTe: ['లీఫ్ కర్ల్ లక్షణాలు గుర్తించండి.', 'సంక్రమిత ఆకులు తొలగించండి.', 'ఫంగిసైడ్ వాడండి.'], keyPointsEn: ['Identify leaf curl symptoms.', 'Remove infected leaves.', 'Use fungicide.'], safety: false },
  { id: 'v5', titleTe: 'జొన్న & వరి పోషక నిర్వహణ', titleEn: 'High-Yield Jowar & Paddy Nutrient Management', category: 'paddy', language: 'te', duration: '09:00', searchQuery: 'jowar paddy nutrient management high yield', keyPointsTe: ['సమతుల్య ఎరువులు వాడండి.', 'నైట్రోజన్ విభజన చేయండి.', 'మట్టి పరీక్ష చేయండి.'], keyPointsEn: ['Use balanced fertilizers.', 'Split nitrogen application.', 'Test soil.'], safety: false },
  { id: 'v6', titleTe: 'నేల పరీక్ష & నమూనా సేకరణ', titleEn: 'Soil Testing & Proper Sample Collection', category: 'organic', language: 'en', duration: '04:50', searchQuery: 'soil testing sample collection before sowing', keyPointsTe: ['10 సెంటీమీటర్ల లోతు నుండి నమూనా తీయండి.', 'మిశ్రమం చేసి పంపండి.', 'ఫలితాల ఆధారంగా ఎరువులు వాడండి.'], keyPointsEn: ['Take sample from 10cm depth.', 'Mix and send.', 'Apply fertilizers based on results.'], safety: false },
]

const CATEGORIES = [
  { value: 'all', te: 'అన్నీ', en: 'All' },
  { value: 'tomato', te: '🍅 కూరగాయలు', en: '🍅 Tomato & Veg' },
  { value: 'paddy', te: '🌾 వరి & జొన్న', en: '🌾 Paddy & Jowar' },
  { value: 'drip', te: '💧 డ్రిప్', en: '💧 Drip & Irrigation' },
  { value: 'pest', te: '🛡️ సస్యరక్షణ', en: '🛡️ Safe Pest Control' },
  { value: 'organic', te: '🌿 సేంద్రీయ', en: '🌿 Organic' },
]

const SAVED_KEY = 'ff_saved_videos'
const FLAGGED_KEY = 'ff_flagged_videos'

export default function VideosPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [category, setCategory] = useState<string>('all')
  const [languageFilter, setLanguageFilter] = useState<string>('all')
  const [tab, setTab] = useState<'all' | 'saved'>('all')
  const [saved, setSaved] = useState<string[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setSaved(parsed)
      }
    } catch {
      setSaved([])
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(saved))
    } catch {
      // ignore
    }
  }, [saved])

  const toggleSave = (id: string) => {
    setSaved((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const flagVideo = (id: string) => {
    try {
      const raw = localStorage.getItem(FLAGGED_KEY)
      const list = raw ? JSON.parse(raw) : []
      list.push({ videoId: id, reason: 'Reported by user', createdAt: new Date().toISOString() })
      localStorage.setItem(FLAGGED_KEY, JSON.stringify(list))
    } catch {
      // ignore
    }
    alert(t('రిపోర్ట్ చేయబడింది.', 'Reported.'))
  }

  const speak = (v: Video) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const points = lang === 'te' ? v.keyPointsTe : v.keyPointsEn
      const text = points.join('. ')
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      window.speechSynthesis.speak(u)
    } catch {
      // ignore
    }
  }

  const filtered = VIDEOS.filter((v) => {
    const catOk = category === 'all' || v.category === category
    const langOk = languageFilter === 'all' || v.language === languageFilter
    const tabOk = tab === 'all' || saved.includes(v.id)
    const qOk = !query || v.titleTe.toLowerCase().includes(query.toLowerCase()) || v.titleEn.toLowerCase().includes(query.toLowerCase())
    return catOk && langOk && tabOk && qOk
  })

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-gray-900">
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3 max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="text-sm font-extrabold text-gray-900">Learn Farming</p>
            <p className="text-[10px] text-gray-500">వ్యవసాయం నేర్చుకోండి</p>
          </div>
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
            className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
          >
            {lang === 'te' ? 'EN' : 'TE'}
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
          {t('భద్రతా గమనిక: రసాయన డోసేజ్‌లను పంట లేబుల్‌తో తనిఖీ చేయండి మరియు పూర్తి పొలంలో స్ప్రే చేయడానికి ముందు స్థానిక RBK / వ్యవసాయ అధికారిని సంప్రదించండి.', 'Safety Note: Always verify chemical dosages against the product label and consult your local Rythu Bharosa Kendra (RBK) / agricultural officer before spraying on a full field.')}
        </div>

        <div className="flex gap-2">
          {(['all', 'saved'] as const).map((tb) => (
            <button
              key={tb}
              type="button"
              onClick={() => setTab(tb)}
              className={`px-3 py-2 rounded-full text-xs font-bold border ${tab === tb ? 'bg-[#7C3AED] text-white border-[#7C3AED]' : 'bg-white text-gray-700 border-gray-200'}`}
            >
              {tb === 'all' ? t('అన్నీ', 'All') : t('నా సేవ్ చేసిన వీడియోలు', 'Saved Videos')}
            </button>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={`shrink-0 px-3 py-2 rounded-full text-xs font-bold border ${category === c.value ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-gray-700 border-gray-200'}`}
            >
              {lang === 'te' ? c.te : c.en}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          {(['all', 'te', 'en'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLanguageFilter(l)}
              className={`px-3 py-2 rounded-full text-xs font-bold border ${languageFilter === l ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white text-gray-700 border-gray-200'}`}
            >
              {l === 'all' ? t('అన్నీ', 'All') : l === 'te' ? 'తెలుగు' : 'English'}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('శోధించండి', 'Search')}
            className="w-full h-11 rounded-xl border border-gray-200 pl-10 pr-3 text-gray-900"
          />
        </div>

        <div className="space-y-3">
          {filtered.map((v) => (
            <div key={v.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-extrabold text-gray-900">{lang === 'te' ? v.titleTe : v.titleEn}</p>
                  <p className="text-xs text-gray-500">{v.duration} • Official Agri-Extension / Educational Guide</p>
                </div>
                {v.safety && (
                  <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                    ⚠️ Safety Priority
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(v.searchQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-10 rounded-full bg-[#7C3AED] text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                >
                  ▶ {t('వీడియో చూడండి', 'Watch on YouTube')}
                </a>
                <button
                  type="button"
                  onClick={() => setExpanded(expanded === v.id ? null : v.id)}
                  className="h-10 px-3 rounded-full border border-gray-200 text-gray-600 text-xs font-bold"
                >
                  {t('వివరాలు', 'Details')}
                </button>
              </div>

              {expanded === v.id && (
                <div className="rounded-xl bg-gray-50 p-3 space-y-2">
                  <p className="text-xs font-bold text-gray-700">{t('ముఖ్య అంశాలు', 'Key Points')}</p>
                  <ul className="list-disc pl-5 text-xs text-gray-600 space-y-1">
                    {(lang === 'te' ? v.keyPointsTe : v.keyPointsEn).map((kp, i) => (
                      <li key={i}>{kp}</li>
                    ))}
                  </ul>
                  {v.safety && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-2 text-xs text-amber-800">
                      {t('రసాయన భద్రత: చిన్న ప్రాంతంలో పరీక్షించి, రక్షణ గేర్ ధరించండి.', 'Chemical safety: test on small patch first and wear protective gear.')}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => speak(v)}
                      className="inline-flex items-center gap-2 text-xs font-bold text-[#16A34A]"
                    >
                      <Volume2 className="h-3 w-3" /> 🔊 {t('వినండి', 'Listen')}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSave(v.id)}
                      className="inline-flex items-center gap-2 text-xs font-bold text-[#2563EB]"
                    >
                      <Bookmark className="h-3 w-3" /> {saved.includes(v.id) ? t('సేవ్ చేయబడింది', 'Saved') : t('సేవ్ చేయి', 'Bookmark')}
                    </button>
                    <button
                      type="button"
                      onClick={() => flagVideo(v.id)}
                      className="inline-flex items-center gap-2 text-xs font-bold text-red-600"
                    >
                      <Flag className="h-3 w-3" /> {t('రిపోర్ట్', 'Report Unsafe')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
              {t('వీడియోలు లేవు.', 'No videos.')}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}