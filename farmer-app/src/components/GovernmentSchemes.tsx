'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ExternalLink, Landmark } from 'lucide-react'

type Lang = 'te' | 'en'

type Scheme = {
  id: string
  nameTe: string
  nameEn: string
  summaryTe: string
  summaryEn: string
  url: string
}

const SCHEMES: Scheme[] = [
  {
    id: 'pm-kisan',
    nameTe: 'PM-KISAN',
    nameEn: 'PM-KISAN',
    summaryTe: 'రైతు కుటుంబాలకు ఆదాయ మద్దతు.',
    summaryEn: 'Income support for farmers.',
    url: 'https://pmkisan.gov.in',
  },
  {
    id: 'pmfby',
    nameTe: 'PM Fasal Bima Yojana (PMFBY)',
    nameEn: 'PM Fasal Bima Yojana (PMFBY)',
    summaryTe: 'పంట నష్టానికి బీమా కవరేజ్.',
    summaryEn: 'Crop insurance coverage.',
    url: 'https://pmfby.gov.in',
  },
  {
    id: 'enam',
    nameTe: 'e-NAM (National Agriculture Market)',
    nameEn: 'e-NAM (National Agriculture Market)',
    summaryTe: 'ఆన్‌లైన్ మండి వ్యాపారం.',
    summaryEn: 'Online mandi trading.',
    url: 'https://enam.gov.in',
  },
  {
    id: 'soil-health',
    nameTe: 'Soil Health Card',
    nameEn: 'Soil Health Card',
    summaryTe: 'నేల పరీక్ష & పోషక స్థితి.',
    summaryEn: 'Soil testing & nutrient status.',
    url: 'https://soilhealth.dac.gov.in',
  },
  {
    id: 'kcc-myscheme',
    nameTe: 'Kisan Credit Card / myScheme',
    nameEn: 'Kisan Credit Card / myScheme',
    summaryTe: 'వ్యవసాయ రుణాలు & పథకాలు.',
    summaryEn: 'Farm loans & agriculture schemes.',
    url: 'https://www.myscheme.gov.in/search/category/Agriculture,Rural%20%26%20Environment',
  },
  {
    id: 'ap-agri',
    nameTe: 'AP Agriculture Department',
    nameEn: 'AP Agriculture Department',
    summaryTe: 'ఆంధ్రప్రదేశ్ అధికారిక వ్యవసాయ పోర్టల్.',
    summaryEn: 'Andhra Pradesh official agriculture portal.',
    url: 'https://apagrisnet.gov.in',
  },
]

export default function GovernmentSchemes() {
  const [lang, setLang] = useState<Lang>('te')
  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  return (
    <Card className="rounded-2xl border border-gray-100 shadow-sm bg-white overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-amber-400 to-amber-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-100 border border-amber-200">
              <Landmark className="h-4 w-4 text-amber-700" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900">
                {t('ప్రభుత్వ పథకాలు', 'Government Schemes')}
              </CardTitle>
              <p className="text-xs text-gray-500">
                {t('అధికారిక పోర్టల్స్', 'Official portals')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'te' ? 'en' : 'te'))}
            className="h-9 px-3 rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700"
          >
            {lang === 'te' ? 'EN' : 'TE'}
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {SCHEMES.map((scheme) => (
          <div
            key={scheme.id}
            className="rounded-xl border border-gray-100 bg-gray-50/40 p-4 space-y-2"
          >
            <p className="text-sm font-bold text-gray-900">
              {lang === 'te' ? scheme.nameTe : scheme.nameEn}
            </p>
            <p className="text-xs text-gray-600">
              {lang === 'te' ? scheme.summaryTe : scheme.summaryEn}
            </p>
            <a
              href={scheme.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800"
            >
              {t('అధికారిక పోర్టల్ →', 'Official Portal →')}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
