// Shared mandi reference data used by the price forecast widget and the farmer assistant.

export type PriceTrend = 'up' | 'down' | 'stable'

export interface MandiCrop {
  id: string
  name: string
  teName: string
  emoji: string
  /** Reference price per quintal in rupees. */
  basePrice: number
  /** Projected price change (%) for the next 7 days, starting with today (0). */
  forecastPercent: number[]
  /** Words that identify this crop in English or Telugu. */
  aliases: string[]
  mandis: { mandi: string; min: number; max: number }[]
}

export const MANDI_CROPS: MandiCrop[] = [
  {
    id: 'tomato',
    name: 'Tomato',
    teName: 'టమాటా',
    emoji: '🍅',
    basePrice: 1280,
    forecastPercent: [0, 2.4, 5.1, 8.3, 10.2, 9.1, 11.6],
    aliases: ['tomato', 'tomatoes', 'టమాటా', 'టమేటా', 'టమోటా', 'టమాటాలు'],
    mandis: [
      { mandi: 'Madanapalle', min: 1080, max: 1490 },
      { mandi: 'Nellore', min: 1010, max: 1420 },
      { mandi: 'Guntur', min: 1040, max: 1460 },
    ],
  },
  {
    id: 'paddy',
    name: 'Paddy',
    teName: 'వరి',
    emoji: '🍚',
    basePrice: 1880,
    forecastPercent: [0, -1.2, -2.8, -4.1, -5.4, -4.2, -6.1],
    aliases: ['paddy', 'rice', 'వరి', 'బియ్యం', 'ధాన్యం'],
    mandis: [
      { mandi: 'Madanapalle', min: 1750, max: 2030 },
      { mandi: 'Nellore', min: 1720, max: 1995 },
      { mandi: 'Guntur', min: 1735, max: 2010 },
    ],
  },
  {
    id: 'groundnut',
    name: 'Groundnut',
    teName: 'వేరుశనగ',
    emoji: '🥜',
    basePrice: 5260,
    forecastPercent: [0, 1.4, 2.9, 3.8, 5.6, 6.9, 7.4],
    aliases: ['groundnut', 'peanut', 'వేరుశనగ', 'పల్లీ'],
    mandis: [
      { mandi: 'Madanapalle', min: 4880, max: 5650 },
      { mandi: 'Nellore', min: 4920, max: 5700 },
      { mandi: 'Guntur', min: 4900, max: 5680 },
    ],
  },
  {
    id: 'chilli',
    name: 'Red Chilli',
    teName: 'మిరపకాయ',
    emoji: '🌶️',
    basePrice: 9050,
    forecastPercent: [0, 1.8, 3.2, 2.4, 4.9, 6.2, 5.8],
    aliases: ['chilli', 'chili', 'chillies', 'red chilli', 'మిర్చి', 'మిరప', 'మిరపకాయ'],
    mandis: [
      { mandi: 'Guntur', min: 8380, max: 9780 },
      { mandi: 'Nellore', min: 8450, max: 9850 },
      { mandi: 'Kadapa', min: 8200, max: 9600 },
    ],
  },
  {
    id: 'cotton',
    name: 'Cotton',
    teName: 'పత్తి',
    emoji: '☁️',
    basePrice: 5740,
    forecastPercent: [0, -0.8, -2.1, -3.4, -2.6, -4.8, -5.5],
    aliases: ['cotton', 'పత్తి', 'పత్తికాయ'],
    mandis: [
      { mandi: 'Adoni', min: 5380, max: 6100 },
      { mandi: 'Nellore', min: 5350, max: 6050 },
      { mandi: 'Guntur', min: 5370, max: 6080 },
    ],
  },
  {
    id: 'onion',
    name: 'Onion',
    teName: 'ఉల్లిపాయ',
    emoji: '🧅',
    basePrice: 1450,
    forecastPercent: [0, 1.1, 0.4, 1.9, 2.2, 1.5, 2.8],
    aliases: ['onion', 'onions', 'ఉల్లి', 'ఉల్లిపాయ', 'ఉల్లిపాయలు'],
    mandis: [
      { mandi: 'Madanapalle', min: 1260, max: 1650 },
      { mandi: 'Nellore', min: 1290, max: 1680 },
      { mandi: 'Guntur', min: 1275, max: 1665 },
    ],
  },
]

export interface CropForecast {
  crop: MandiCrop
  /** Projected price for each of the 7 days in rupees per quintal. */
  prices: number[]
  trend: PriceTrend
  changePercent: number
}

export function getCropForecast(crop: MandiCrop): CropForecast {
  const prices = crop.forecastPercent.map((pct) => Math.round(crop.basePrice * (1 + pct / 100)))
  const changePercent = Math.round(((prices[prices.length - 1] - prices[0]) / prices[0]) * 1000) / 10
  let trend: PriceTrend = 'stable'
  if (changePercent >= 1.5) trend = 'up'
  else if (changePercent <= -1.5) trend = 'down'
  return { crop, prices, trend, changePercent }
}

export function getForecastRecommendation(trend: PriceTrend, lang: 'en' | 'te'): string {
  if (lang === 'te') {
    if (trend === 'up') return '2-3 రోజులు నిల్వ చేసి మంచి ధరకు అమ్మండి.'
    if (trend === 'down') return 'ఇప్పుడే అమ్మడం ఉత్తమం.'
    return 'ధరలు స్థిరంగా ఉన్నాయి. ప్రణాళిక ప్రకారం అమ్మండి.'
  }
  if (trend === 'up') return 'Hold stock 2-3 days for a better price.'
  if (trend === 'down') return 'Best time to sell now.'
  return 'Prices are stable. Sell as planned.'
}

export function findMandiCrop(query: string): MandiCrop | null {
  const needle = query.toLowerCase().trim()
  if (!needle) return null
  for (const crop of MANDI_CROPS) {
    if (crop.aliases.some((alias) => needle.includes(alias.toLowerCase()))) return crop
    if (needle.includes(crop.name.toLowerCase()) || needle.includes(crop.teName)) return crop
  }
  return null
}

export function getCropMandiRange(crop: MandiCrop): { min: number; max: number } {
  const mins = crop.mandis.map((m) => m.min)
  const maxs = crop.mandis.map((m) => m.max)
  return { min: Math.min(...mins), max: Math.max(...maxs) }
}
