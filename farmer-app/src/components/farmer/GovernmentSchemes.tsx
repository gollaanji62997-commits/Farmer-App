'use client'

import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Droplets,
  ExternalLink,
  IndianRupee,
  Landmark,
  ShieldCheck,
  Sprout,
  X,
} from 'lucide-react'
import { useI18nStore } from '@/stores/i18n-store'

type Lang = 'en' | 'te'
type Category = 'all' | 'financial' | 'insurance' | 'irrigation'

interface Scheme {
  id: string
  category: Exclude<Category, 'all'>
  icon: 'rupee' | 'sprout' | 'shield' | 'droplets'
  nameEn: string
  nameTe: string
  benefitEn: string
  benefitTe: string
  eligibilityEn: string[]
  eligibilityTe: string[]
  stepsEn: string[]
  stepsTe: string[]
  portalLabel: string
  portalUrl: string
}

const SCHEMES: Scheme[] = [
  {
    id: 'pm-kisan',
    category: 'financial',
    icon: 'rupee',
    nameEn: 'PM-KISAN',
    nameTe: 'పీఎం-కిసాన్',
    benefitEn:
      '₹6,000 per year in three equal instalments (₹2,000 each) directly to the farmer bank account.',
    benefitTe:
      'సంవత్సరానికి ₹6,000, మూడు సమాన వాయిదాలుగా (ఒక్కో వాయిదా ₹2,000) నేరుగా రైతు బ్యాంకు ఖాతాకు.',
    eligibilityEn: [
      'Small and marginal farmers with land records',
      'Aadhaar-linked bank account in the farmer name',
      'Income tax payer and government employee families are excluded',
    ],
    eligibilityTe: [
      'భూమి రికార్డులు ఉన్న చిన్న మరియు సన్నకారు రైతులు',
      'రైతు పేరుపై ఆధార్ లింక్ చేసిన బ్యాంకు ఖాతా',
      'ఆదాయపు పన్ను చెల్లింపులు మరియు ప్రభుత్వ ఉద్యోగ కుటుంబాలు మినహాయింపు',
    ],
    stepsEn: [
      'Open the PM-KISAN portal and select "New Farmer Registration".',
      'Enter Aadhaar, mobile number and bank details.',
      'Upload land record and bank passbook copy at the CSC or Village Secretariat.',
      'Submit and keep the registration number to track status.',
    ],
    stepsTe: [
      'పీఎం-కిసాన్ పోర్టల్ తెరిచి "New Farmer Registration" ఎంచుకోండి.',
      'ఆధార్, మొబైల్ నంబర్ మరియు బ్యాంకు వివరాలు నమోదు చేయండి.',
      'భూమి రికార్డు మరియు బ్యాంకు పాస్‌బుక్ ప్రతిని సీఎస్‌సీ లేదా గ్రామ సచివాలయంలో అప్‌లోడ్ చేయండి.',
      'సమర్పించి, స్థితి చూసుకోవడానికి రిజిస్ట్రేషన్ నంబర్ దాచుకోండి.',
    ],
    portalLabel: 'pmkisan.gov.in',
    portalUrl: 'https://pmkisan.gov.in',
  },
  {
    id: 'rythu-bharosa',
    category: 'financial',
    icon: 'sprout',
    nameEn: 'AP Rythu Bharosa / Annadata Sukhibhava',
    nameTe: 'ఏపీ రైతు భరోసా / అన్నదాత సుఖీభవ',
    benefitEn:
      'Annual investment support for Andhra Pradesh farmers, paid in instalments before the sowing season.',
    benefitTe:
      'ఆంధ్రప్రదేశ్ రైతులకు సంవత్సరానికి పెట్టుబడి సహాయం, విత్తన సమయానికి ముందు వాయిదాలుగా చెల్లిస్తారు.',
    eligibilityEn: [
      'Farmer families of Andhra Pradesh with cultivable land',
      'Land records updated in the state farmer database',
      'Aadhaar-linked bank account in the farmer name',
    ],
    eligibilityTe: [
      'సాగుభూమి ఉన్న ఆంధ్రప్రదేశ్ రైతు కుటుంబాలు',
      'రాష్ట్ర రైతు డేటాబేస్‌లో నవీకరించిన భూమి రికార్డులు',
      'రైతు పేరుపై ఆధార్ లింక్ చేసిన బ్యాంకు ఖాతా',
    ],
    stepsEn: [
      'Check your name in the AP farmer beneficiary list at the Village Secretariat.',
      'Verify Aadhaar and bank account details with the Agriculture Extension Officer.',
      'Update land records if the survey number or owner name has changed.',
      'Instalment status is sent by SMS to the registered mobile number.',
    ],
    stepsTe: [
      'గ్రామ సచివాలయంలో ఏపీ రైతు లబ్ధిదారుల జాబితాలో మీ పేరు చూసుకోండి.',
      'వ్యవసాయ విస్తరణ అధికారితో ఆధార్ మరియు బ్యాంకు వివరాలు ధృవీకరించండి.',
      'సర్వే నంబర్ లేదా యజమాని పేరు మారినట్లయితే భూమి రికార్డులు నవీకరించండి.',
      'వాయిదా స్థితి నమోదిత మొబైల్ నంబర్‌కు ఎస్‌ఎంఎస్ ద్వారా వస్తుంది.',
    ],
    portalLabel: 'rythubharosa.ap.gov.in',
    portalUrl: 'https://rythubharosa.ap.gov.in',
  },
  {
    id: 'pmfby',
    category: 'insurance',
    icon: 'shield',
    nameEn: 'PMFBY (Crop Insurance)',
    nameTe: 'పీఎంఎఫ్‌బీవై (పంట బీమా)',
    benefitEn:
      'Crop insurance against drought, flood, pest attack and cyclone damage with a low farmer premium.',
    benefitTe:
      'కరువు, వరద, తెగుళ్లు మరియు తుఫాను నష్టాలకు తక్కువ రైతు ప్రీమియంతో పంట బీమా రక్షణ.',
    eligibilityEn: [
      'Farmers growing notified crops in the notified area',
      'Loanee and non-loanee farmers can both enrol',
      'Enrol before the cut-off date of the season',
    ],
    eligibilityTe: [
      'నోటిఫైడ్ ప్రాంతంలో నోటిఫైడ్ పంటలు సాగు చేసే రైతులు',
      'రుణం తీసుకున్న మరియు తీసుకోని రైతులు ఇద్దరూ చేరవచ్చు',
      'సీజన్ చివరి తేదీకి ముందు నమోదు చేసుకోవాలి',
    ],
    stepsEn: [
      'Open the PMFBY portal and choose "Farmer Corner".',
      'Select your state, district and crop, then fill in the bank and Aadhaar details.',
      'Pay the premium online or through the bank or CSC.',
      'For a claim, report crop loss within 72 hours to the insurance company or bank.',
    ],
    stepsTe: [
      'పీఎంఎఫ్‌బీవై పోర్టల్ తెరిచి "Farmer Corner" ఎంచుకోండి.',
      'మీ రాష్ట్రం, జిల్లా మరియు పంట ఎంచుకుని బ్యాంకు, ఆధార్ వివరాలు నింపండి.',
      'ప్రీమియం ఆన్‌లైన్‌లో లేదా బ్యాంకు, సీఎస్‌సీ ద్వారా చెల్లించండి.',
      'క్లెయిమ్ కోసం పంట నష్టాన్ని 72 గంటల్లో బీమా సంస్థ లేదా బ్యాంకుకు తెలియజేయండి.',
    ],
    portalLabel: 'pmfby.gov.in',
    portalUrl: 'https://pmfby.gov.in',
  },
  {
    id: 'micro-irrigation',
    category: 'irrigation',
    icon: 'droplets',
    nameEn: 'Micro / Drip Irrigation Subsidy',
    nameTe: 'మైక్రో / డ్రిప్ నీటిపారుదల రాయితీ',
    benefitEn:
      'Subsidy on drip and sprinkler systems under PMKSY, with higher support for small and marginal farmers.',
    benefitTe:
      'పీఎంకేఎస్‌వై కింద డ్రిప్ మరియు స్ప్రింక్లర్ వ్యవస్థలపై రాయితీ; చిన్న, సన్నకారు రైతులకు ఎక్కువ సహాయం.',
    eligibilityEn: [
      'Farmers with a valid land record and water source',
      'Small and marginal farmers get a higher subsidy share',
      'One subsidy per beneficiary for the same land',
    ],
    eligibilityTe: [
      'చెల్లుబాటు అయ్యే భూమి రికార్డు మరియు నీటి వనరు ఉన్న రైతులు',
      'చిన్న, సన్నకారు రైతులకు ఎక్కువ రాయితీ వాటా',
      'ఒకే భూమికి ఒక లబ్ధిదారుకు ఒకే రాయితీ',
    ],
    stepsEn: [
      'Apply through the AP Micro Irrigation portal or the local Agriculture Office.',
      'Attach land record, Aadhaar, bank passbook and water source proof.',
      'The supplier installs the system after the field verification.',
      'Subsidy is credited to the bank account after installation is verified.',
    ],
    stepsTe: [
      'ఏపీ మైక్రో ఇరిగేషన్ పోర్టల్ లేదా స్థానిక వ్యవసాయ కార్యాలయంలో దరఖాస్తు చేయండి.',
      'భూమి రికార్డు, ఆధార్, బ్యాంకు పాస్‌బుక్ మరియు నీటి వనరు రుజువు జత చేయండి.',
      'క్షేత్ర తనిఖీ తర్వాత సరఫరాదారు వ్యవస్థను అమర్చుతారు.',
      'అమరిక ధృవీకరణ తర్వాత రాయితీ బ్యాంకు ఖాతాకు జమ అవుతుంది.',
    ],
    portalLabel: 'pmksy.gov.in',
    portalUrl: 'https://pmksy.gov.in',
  },
]

const CATEGORIES: { id: Category; en: string; te: string }[] = [
  { id: 'all', en: 'All', te: 'అన్నీ' },
  { id: 'financial', en: 'Financial Aid', te: 'ఆర్థిక సహాయం' },
  { id: 'insurance', en: 'Insurance', te: 'బీమా' },
  { id: 'irrigation', en: 'Irrigation', te: 'నీటిపారుదల' },
]

const ICONS = {
  rupee: IndianRupee,
  sprout: Sprout,
  shield: ShieldCheck,
  droplets: Droplets,
} as const

export default function GovernmentSchemes({ lang: langProp }: { lang?: Lang }) {
  const storeLang = useI18nStore((s) => s.lang)
  const lang: Lang = langProp ?? (storeLang === 'te' ? 'te' : 'en')
  const [category, setCategory] = useState<Category>('all')
  const [activeScheme, setActiveScheme] = useState<Scheme | null>(null)

  const list = useMemo(
    () => (category === 'all' ? SCHEMES : SCHEMES.filter((s) => s.category === category)),
    [category]
  )

  const tr = {
    title: lang === 'te' ? 'ప్రభుత్వ రైతు పథకాలు' : 'Government Farmer Schemes',
    subtitle:
      lang === 'te'
        ? 'ఆంధ్రప్రదేశ్ మరియు భారత ప్రభుత్వ ముఖ్య రైతు పథకాలు'
        : 'Key Andhra Pradesh and India farmer schemes',
    eligibility: lang === 'te' ? 'అర్హత జాబితా' : 'Eligibility checklist',
    apply: lang === 'te' ? 'దరఖాస్తు / అధికారిక పోర్టల్' : 'How to Apply / Official Portal',
    stepsTitle: lang === 'te' ? 'దరఖాస్తు విధానం' : 'How to apply — step by step',
    visitPortal: lang === 'te' ? 'అధికారిక పోర్టల్ తెరవండి' : 'Open official portal',
    close: lang === 'te' ? 'మూసివేయండి' : 'Close',
  }

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-5 text-slate-900 ring-1 ring-inset ring-emerald-100">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Landmark className="h-5 w-5 text-emerald-600" />
            {tr.title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{tr.subtitle}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
          <Sprout className="h-3.5 w-3.5" />
          AP / India
        </span>
      </div>

      {/* Category filter tabs */}
      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Scheme categories">
        {CATEGORIES.map((c) => {
          const active = category === c.id
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(c.id)}
              className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-emerald-700 text-white ring-1 ring-inset ring-emerald-800'
                  : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {lang === 'te' ? c.te : c.en}
            </button>
          )
        })}
      </div>

      {/* Scheme cards */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {list.map((scheme) => {
          const Icon = ICONS[scheme.icon]
          const eligibility = lang === 'te' ? scheme.eligibilityTe : scheme.eligibilityEn
          return (
            <article
              key={scheme.id}
              className="flex min-w-0 flex-col rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 ring-1 ring-inset ring-emerald-100"
            >
              <div className="flex items-start gap-3">
                <span className="rounded-full bg-emerald-100 p-2 text-emerald-700">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="text-sm font-semibold text-slate-900">
                  {lang === 'te' ? scheme.nameTe : scheme.nameEn}
                </h3>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-700">
                {lang === 'te' ? scheme.benefitTe : scheme.benefitEn}
              </p>

              <div className="mt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {tr.eligibility}
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                  {eligibility.map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveScheme(scheme)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
                >
                  {tr.apply}
                </button>
                <a
                  href={scheme.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                  title={scheme.portalLabel}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {scheme.portalLabel}
                </a>
              </div>
            </article>
          )
        })}
      </div>

      {/* Apply guide modal */}
      {activeScheme && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={tr.stepsTitle}
          onClick={() => setActiveScheme(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-emerald-200 bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                {lang === 'te' ? activeScheme.nameTe : activeScheme.nameEn}
              </h3>
              <button
                type="button"
                onClick={() => setActiveScheme(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label={tr.close}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1 text-xs text-emerald-700">{tr.stepsTitle}</p>

            <ol className="mt-3 space-y-2 text-sm text-slate-700">
              {(lang === 'te' ? activeScheme.stepsTe : activeScheme.stepsEn).map((step, i) => (
                <li key={step} className="flex items-start gap-2">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-700">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={activeScheme.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800"
              >
                <ExternalLink className="h-4 w-4" />
                {tr.visitPortal}
              </a>
              <button
                type="button"
                onClick={() => setActiveScheme(null)}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                {tr.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
