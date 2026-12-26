'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Play, ExternalLink, Video } from 'lucide-react'

type Lang = 'te' | 'en'

type VideoItem = {
  id: string
  titleTe: string
  titleEn: string
  icon: string
  url: string
}

const VIDEOS: VideoItem[] = [
  {
    id: 'rythu-bharosa',
    titleTe: 'రైతు భరోసా కేంద్రం / AP వ్యవసాయం (తెలుగు)',
    titleEn: 'Rythu Bharosa Kendra / AP Agriculture (Telugu)',
    icon: '📺',
    url: 'https://www.youtube.com/results?search_query=AP+agriculture+telugu+farming+tips',
  },
  {
    id: 'tomato-pest',
    titleTe: 'టమాటా & కూరగాయల పురుగు నివారణ (తెలుగు)',
    titleEn: 'Tomato & Vegetable Pest Management (Telugu)',
    icon: '🍅',
    url: 'https://www.youtube.com/results?search_query=Tomato+vegetable+pest+management+telugu',
  },
  {
    id: 'organic-neem',
    titleTe: 'సేంద్రియ వ్యవసాయం & వేప నూనె (తెలుగు)',
    titleEn: 'Organic Farming & Neem Oil Preparation (Telugu)',
    icon: '🌿',
    url: 'https://www.youtube.com/results?search_query=Organic+farming+neem+oil+preparation+telugu',
  },
  {
    id: 'drip-irrigation',
    titleTe: 'డ్రిప్ ఇరిగేషన్ & నీటి నిర్వహణ (తెలుగు)',
    titleEn: 'Drip Irrigation & Water Management (Telugu)',
    icon: '💧',
    url: 'https://www.youtube.com/results?search_query=Drip+irrigation+water+management+telugu',
  },
]

export default function LearnFarmingVideos() {
  const [lang, setLang] = useState<Lang>('te')
  const t = (te: string, en: string) => (lang === 'te' ? te : en)

  return (
    <Card className="rounded-2xl border border-gray-100 shadow-sm bg-white overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-purple-400 to-purple-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-purple-100 border border-purple-200">
              <Video className="h-4 w-4 text-purple-700" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-gray-900">
                {t('వ్యవసాయ వీడియోలు', 'Learn Farming Videos')}
              </CardTitle>
              <p className="text-xs text-gray-500">
                {t('YouTube లో చూడండి', 'Watch on YouTube')}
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
        {VIDEOS.map((video) => (
          <div
            key={video.id}
            className="rounded-xl border border-gray-100 bg-gray-50/40 p-4 space-y-2"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-2xl shrink-0">
                {video.icon}
              </span>
              <p className="flex-1 min-w-0 text-sm font-bold text-gray-900 leading-snug break-words">
                {lang === 'te' ? video.titleTe : video.titleEn}
              </p>
            </div>
            <a
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-purple-600 text-white text-xs font-bold hover:bg-purple-700"
            >
              <Play className="h-3.5 w-3.5" />
              {t('YouTube లో చూడండి →', 'Watch on YouTube →')}
            </a>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
