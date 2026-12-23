'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Volume2,
  X,
  Share2,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react'

type Lang = 'te' | 'en'

type Scheme = {
  id: string
  name: string
  benefitTe: string
  benefitEn: string
  category: string
  landSize: string[]
  farmerType: string[]
  stepsTe: string[]
  stepsEn: string[]
  docs: string[]
  portal: string
  emoji: string
}

const SCHEMES: Scheme[] = [
  {
    id: 'pm-kisan',
    name: 'PM-KISAN Samman Nidhi',
    benefitTe: 'రైతు కుటుంబానికి సంవత్సరానికి సాధారణంగా ₹6,000 (3 వాయిదాలు).',
    benefitEn: 'Typically ₹6,000 per year per farmer family in 3 installments.',
    category: 'cash',
    landSize: ['small', 'medium', 'large'],
    farmerType: ['owner', 'tenant'],
    stepsTe: [
      'గ్రామ సచివాలయం / RBK కి వెళ్లండి.',
      'PM-KISAN రిజిస్ట్రేషన్ ఫారం అడగండి.',
      'ఆధార్, భూమి పాస్‌బుక్, బ్యాంక్ పాస్‌బుక్ ఇవ్వండి.',
      'అధికారి వెరిఫై చేసి పేరు నమోదు చేస్తారు.',
    ],
    stepsEn: [
      'Visit Village Secretariat / RBK.',
      'Ask for PM-KISAN registration form.',
      'Submit Aadhaar, land passbook, bank passbook.',
      'Official verifies and registers your name.',
    ],
    docs: ['Aadhaar Card', 'Pattadar Passbook / 1B', 'Bank Passbook', 'Active Mobile Number', 'Passport Photo'],
    portal: 'https://pmkisan.gov.in',
    emoji: '💰',
  },
  {
    id: 'pmfby',
    name: 'PM Fasal Bima Yojana (PMFBY)',
    benefitTe: 'కరువు/వరద/తెగులు వల్ల పంట నష్టానికి బీమా కవరేజ్.',
    benefitEn: 'Crop insurance coverage against drought, flood, and pest loss.',
    category: 'insurance',
    landSize: ['small', 'medium', 'large'],
    farmerType: ['owner', 'tenant'],
    stepsTe: [
      'బ్యాంకు / CSC / RBK కి వెళ్లండి.',
      'PMFBY ఫారం పూరించండి.',
      'పంట వివరాలు & భూమి రికార్డు ఇవ్వండి.',
      'ప్రీమియం చెల్లించండి.',
    ],
    stepsEn: [
      'Visit bank / CSC / RBK.',
      'Fill PMFBY form.',
      'Provide crop details & land record.',
      'Pay premium.',
    ],
    docs: ['Aadhaar Card', 'Pattadar Passbook / 1B', 'Bank Passbook', 'Active Mobile Number', 'Passport Photo'],
    portal: 'https://pmfby.gov.in',
    emoji: '🛡️',
  },
  {
    id: 'kcc',
    name: 'Kisan Credit Card (KCC)',
    benefitTe: 'రైతులకు తక్కువ వడ్డీతో గరిష్టంగా ₹3 లక్షల వరకు రుణం.',
    benefitEn: 'Low-interest short-term farm loan up to ₹3 lakh.',
    category: 'loan',
    landSize: ['small', 'medium', 'large'],
    farmerType: ['owner'],
    stepsTe: [
      'స్థానిక బ్యాంకుకు వెళ్లండి.',
      'KCC దరఖాస్తు ఫారం అడగండి.',
      'భూమి పాస్‌బుక్, ఆధార్, బ్యాంక్ పాస్‌బుక్ ఇవ్వండి.',
      'బ్యాంక్ వెరిఫై చేసి కార్డు ఇస్తుంది.',
    ],
    stepsEn: [
      'Visit local bank.',
      'Ask for KCC application form.',
      'Submit land passbook, Aadhaar, bank passbook.',
      'Bank verifies and issues card.',
    ],
    docs: ['Aadhaar Card', 'Pattadar Passbook / 1B', 'Bank Passbook', 'Active Mobile Number', 'Passport Photo'],
    portal: 'https://www.nabard.org',
    emoji: '🏦',
  },
  {
    id: 'pm-kusum',
    name: 'PM-KUSUM Solar Pump Subsidy',
    benefitTe: 'సోలార్ ఇరిగేషన్ పంపులకు సబ్సిడీ మద్దతు.',
    benefitEn: 'Subsidy support for solar irrigation pumps.',
    category: 'subsidy',
    landSize: ['small', 'medium', 'large'],
    farmerType: ['owner'],
    stepsTe: [
      'APMIP / DISCOM కార్యాలయానికి వెళ్లండి.',
      'సోలార్ పంప్ దరఖాస్తు చేయండి.',
      'భూమి రికార్డు, ఆధార్ ఇవ్వండి.',
    ],
    stepsEn: [
      'Visit APMIP / DISCOM office.',
      'Apply for solar pump.',
      'Submit land record and Aadhaar.',
    ],
    docs: ['Aadhaar Card', 'Pattadar Passbook / 1B', 'Bank Passbook', 'Active Mobile Number', 'Passport Photo'],
    portal: 'https://mnre.gov.in',
    emoji: '💧',
  },
  {
    id: 'drip-subsidy',
    name: 'Micro Irrigation / Drip Subsidy (APMIP / PMKSY)',
    benefitTe: 'డ్రిప్ & స్ప్రింక్లర్ ఇరిగేషన్‌కు సబ్సిడీ.',
    benefitEn: 'Drip & sprinkler irrigation subsidy.',
    category: 'subsidy',
    landSize: ['small', 'medium', 'large'],
    farmerType: ['owner', 'tenant'],
    stepsTe: [
      'APMIP కార్యాలయానికి వెళ్లండి.',
      'డ్రిప్ సబ్సిడీ దరఖాస్తు చేయండి.',
      'భూమి రికార్డు, ఆధార్ ఇవ్వండి.',
    ],
    stepsEn: [
      'Visit APMIP office.',
      'Apply for drip subsidy.',
      'Submit land record and Aadhaar.',
    ],
    docs: ['Aadhaar Card', 'Pattadar Passbook / 1B', 'Bank Passbook', 'Active Mobile Number', 'Passport Photo'],
    portal: 'https://pmksy.gov.in',
    emoji: '💧',
  },
  {
    id: 'soil-health',
    name: 'Soil Health Card Scheme',
    benefitTe: 'ఉచిత నేల పరీక్ష & ఎరువుల సలహా.',
    benefitEn: 'Free soil testing & fertilizer advice.',
    category: 'cash',
    landSize: ['small', 'medium', 'large'],
    farmerType: ['owner', 'tenant'],
    stepsTe: [
      'RBK / వ్యవసాయ కార్యాలయానికి వెళ్లండి.',
      'నేల నమూనా ఇవ్వండి.',
      'సాయిల్ హెల్త్ కార్డ్ పొందండి.',
    ],
    stepsEn: [
      'Visit RBK / agriculture office.',
      'Submit soil sample.',
      'Receive Soil Health Card.',
    ],
    docs: ['Aadhaar Card', 'Pattadar Passbook / 1B', 'Bank Passbook', 'Active Mobile Number', 'Passport Photo'],
    portal: 'https://soilhealth.dac.gov.in',
    emoji: '🌱',
  },
  {
    id: 'state-relief',
    name: 'State Farmer Input / Disaster Relief Support',
    benefitTe: 'తాజా AP/రాష్ట్ర నవీకరణలు స్థానిక RBK వద్ద తనిఖీ చేయండి.',
    benefitEn: 'Check latest AP/State updates at local RBK / Rythu Seva Kendra.',
    category: 'cash',
    landSize: ['small', 'medium', 'large'],
    farmerType: ['owner', 'tenant'],
    stepsTe: [
      'స్థానిక RBK / Rythu Seva Kendra కి వెళ్లండి.',
      'తాజా పథకాలు అడగండి.',
      'అవసరమైన పత్రాలు ఇవ్వండి.',
    ],
    stepsEn: [
      'Visit local RBK / Rythu Seva Kendra.',
      'Ask for latest schemes.',
      'Submit required documents.',
    ],
    docs: ['Aadhaar Card', 'Pattadar Passbook / 1B', 'Bank Passbook', 'Active Mobile Number', 'Passport Photo'],
    portal: 'https://ap.gov.in',
    emoji: '🏛️',
  },
]

const CATEGORIES = [
  { value: 'all', te: 'అన్నీ', en: 'All' },
  { value: 'cash', te: '💰 నగదు', en: '💰 Direct Cash' },
  { value: 'insurance', te: '🛡️ బీమా', en: '🛡️ Crop Insurance' },
  { value: 'subsidy', te: '💧 సబ్సిడీ', en: '💧 Drip & Solar' },
  { value: 'loan', te: '🏦 రుణాలు', en: '🏦 Farm Loan' },
]

const LAND_SIZES = [
  { value: 'all', te: 'అన్నీ', en: 'All' },
  { value: 'small', te: 'చిన్న (< 2 ఎకరాలు)', en: 'Small (< 2 Acres)' },
  { value: 'medium', te: 'మధ్య (2–5 ఎకరాలు)', en: 'Medium (2–5 Acres)' },
  { value: 'large', te: 'పెద్ద (5+ ఎకరాలు)', en: 'Large (5+ Acres)' },
]

const FARMER_TYPES = [
  { value: 'all', te: 'అన్నీ', en: 'All' },
  { value: 'owner', te: 'సొంత భూమి', en: 'Land Owner' },
  { value: 'tenant', te: 'కౌలు రైతు', en: 'Tenant Farmer' },
]

const DOCS_KEY = 'ff_scheme_docs'

export default function SchemesPage() {
  const router = useRouter()
  const [lang, setLang] = useState<Lang>('te')
  const [landSize, setLandSize] = useState<string>('all')
  const [category, setCategory] = useState<string>('all')
  const [farmerType, setFarmerType] = useState<string>('all')
  const [openScheme, setOpenScheme] = useState<Scheme | null>(null)
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({})

  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DOCS_KEY)
      if (raw) setCheckedDocs(JSON.parse(raw))
    } catch {
      setCheckedDocs({})
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(DOCS_KEY, JSON.stringify(checkedDocs))
    } catch {
      // ignore
    }
  }, [checkedDocs])

  const filtered = SCHEMES.filter((s) => {
    const landOk = landSize === 'all' || s.landSize.includes(landSize)
    const catOk = category === 'all' || s.category === category
    const typeOk = farmerType === 'all' || s.farmerType.includes(farmerType)
    return landOk && catOk && typeOk
  })

  const toggleDoc = (doc: string) => {
    setCheckedDocs((prev) => ({ ...prev, [doc]: !prev[doc] }))
  }

  const speak = (s: Scheme) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const text =
        lang === 'te'
          ? `${s.name}. ${s.benefitTe}. దశలు: ${s.stepsTe.join('. ')}.`
          : `${s.name}. ${s.benefitEn}. Steps: ${s.stepsEn.join('. ')}.`
      const u = new SpeechSynthesisUtterance(text)
      u.lang = lang === 'te' ? 'te-IN' : 'en-IN'
      window.speechSynthesis.speak(u)
    } catch {
      // ignore
    }
  }

  const shareWhatsApp = (s: Scheme) => {
    const text = encodeURIComponent(
      `${s.name}\n${lang === 'te' ? s.benefitTe : s.benefitEn}\n${t('పత్రాలు', 'Documents')}: ${s.docs.join(', ')}\n${s.portal}`,
    )
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer')
  }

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
            <p className="text-sm font-extrabold text-gray-900">Govt Schemes</p>
            <p className="text-[10px] text-gray-500">ప్రభుత్వ పథకాలు</p>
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
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
          <p className="text-xs font-bold text-gray-700">{t('భూమి పరిమాణం', 'Land Size')}</p>
          <div className="flex flex-wrap gap-2">
            {LAND_SIZES.map((l) => (
              <button
                key={l.value}
                type="button"
                onClick={() => setLandSize(l.value)}
                className={`px-3 py-2 rounded-full text-xs font-bold border ${landSize === l.value ? 'bg-[#D97706] text-white border-[#D97706]' : 'bg-white text-gray-700 border-gray-200'}`}
              >
                {lang === 'te' ? l.te : l.en}
              </button>
            ))}
          </div>
          <p className="text-xs font-bold text-gray-700">{t('వర్గం', 'Category')}</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={`px-3 py-2 rounded-full text-xs font-bold border ${category === c.value ? 'bg-[#D97706] text-white border-[#D97706]' : 'bg-white text-gray-700 border-gray-200'}`}
              >
                {lang === 'te' ? c.te : c.en}
              </button>
            ))}
          </div>
          <p className="text-xs font-bold text-gray-700">{t('రైతు రకం', 'Farmer Type')}</p>
          <div className="flex flex-wrap gap-2">
            {FARMER_TYPES.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setFarmerType(f.value)}
                className={`px-3 py-2 rounded-full text-xs font-bold border ${farmerType === f.value ? 'bg-[#D97706] text-white border-[#D97706]' : 'bg-white text-gray-700 border-gray-200'}`}
              >
                {lang === 'te' ? f.te : f.en}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filtered.map((s) => (
            <div key={s.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{s.emoji}</span>
                <div>
                  <p className="text-sm font-extrabold text-gray-900">{s.name}</p>
                  <p className="text-xs text-gray-600">{lang === 'te' ? s.benefitTe : s.benefitEn}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenScheme(s)}
                className="w-full h-10 rounded-full bg-[#D97706] text-white text-xs font-bold"
              >
                {t('వివరాలు & అప్లై చేసే విధానం', 'See Steps')}
              </button>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
              {t('పథకాలు లేవు.', 'No schemes.')}
            </div>
          )}
        </div>
      </main>

      {openScheme && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-lg border border-gray-100 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{openScheme.name}</p>
              <button type="button" onClick={() => setOpenScheme(null)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600">{lang === 'te' ? openScheme.benefitTe : openScheme.benefitEn}</p>

            {/* Doc checklist */}
            <div>
              <p className="text-xs font-bold text-gray-700 mb-2">
                {t('పత్రాల చెక్లిస్ట్', 'Document Checklist')} ({Object.values(checkedDocs).filter(Boolean).length} / {openScheme.docs.length} {t('రెడీ', 'Ready')})
              </p>
              <div className="space-y-2">
                {openScheme.docs.map((d) => (
                  <label key={d} className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={!!checkedDocs[d]}
                      onChange={() => toggleDoc(d)}
                      className="h-4 w-4"
                    />
                    {d}
                  </label>
                ))}
              </div>
            </div>

            {/* Steps */}
            <div>
              <p className="text-xs font-bold text-gray-700 mb-2">{t('దశలు', 'Steps')}</p>
              <ol className="list-decimal pl-5 text-sm text-gray-600 space-y-1">
                {(lang === 'te' ? openScheme.stepsTe : openScheme.stepsEn).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>

            <p className="text-[10px] text-gray-400">
              {t('ఎల్లప్పుడూ స్థానిక Rythu Bharosa Kendra (RBK) / అధికారిక పోర్టల్ వద్ద ప్రస్తుత గడువులు మరియు తుది అర్హతను ధృవీకరించండి.', 'Always verify current deadlines and final eligibility at your local Rythu Bharosa Kendra (RBK) / official portal.')}
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => speak(openScheme)}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#16A34A]"
              >
                <Volume2 className="h-4 w-4" /> 🔊 {t('వినండి', 'Listen')}
              </button>
              <a
                href={openScheme.portal}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#2563EB]"
              >
                <ExternalLink className="h-4 w-4" /> {t('అధికారిక పోర్టల్', 'Official Portal')}
              </a>
              <button
                type="button"
                onClick={() => shareWhatsApp(openScheme)}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#16A34A]"
              >
                <Share2 className="h-4 w-4" /> WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}