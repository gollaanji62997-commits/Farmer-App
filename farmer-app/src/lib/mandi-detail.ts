export type CropMeta = {
  slug: string
  commodity: string
  en: string
  te: string
  emoji: string
  /** Approximate road distance to the main mandi. */
  distanceKm: number
  /** Base price per quintal used when no records are loaded yet. */
  baseQuintal: number
}

export const MANDI_CROPS: CropMeta[] = [
  { slug: 'tomato', commodity: 'Tomato', en: 'Tomato', te: 'టమోటా', emoji: '🍅', distanceKm: 18, baseQuintal: 1280 },
  { slug: 'onion', commodity: 'Onion', en: 'Onion', te: 'ఉల్లి', emoji: '🧅', distanceKm: 18, baseQuintal: 1450 },
  { slug: 'chilli', commodity: 'Chilli', en: 'Chilli', te: 'మిరప', emoji: '🌶️', distanceKm: 24, baseQuintal: 9050 },
  { slug: 'ginger', commodity: 'Ginger', en: 'Ginger', te: 'అల్లం', emoji: '🫚', distanceKm: 21, baseQuintal: 6200 },
  { slug: 'jowar', commodity: 'Jowar', en: 'Jowar', te: 'జొన్న', emoji: '🌾', distanceKm: 26, baseQuintal: 3180 },
]

export function findCrop(slug: string | undefined): CropMeta | null {
  if (!slug) return null
  const key = decodeURIComponent(slug).trim().toLowerCase()
  return MANDI_CROPS.find((crop) => crop.slug === key || crop.en.toLowerCase() === key) ?? null
}

export function cropSlug(name: string): string {
  const key = name.trim().toLowerCase()
  return MANDI_CROPS.find((crop) => crop.slug === key || crop.en.toLowerCase() === key)?.slug ?? key
}

export type PriceDay = {
  /** Short date label, e.g. "18 Dec". */
  label: string
  /** ISO date YYYY-MM-DD. */
  iso: string
  min: number
  max: number
  modal: number
}

/** Small deterministic pseudo-random value in [0, 1) from a string seed. */
function seeded(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function isoDay(offsetFromToday: number): string {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() - offsetFromToday)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function dayLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

/**
 * Build the last `days` days of prices from today's range. Agmarknet gives one
 * arrival date only, so earlier days are estimated from today with a stable
 * per-crop pattern. The newest day is always the true record range.
 */
export function buildHistory(
  crop: CropMeta,
  today: { min: number; max: number; modal: number } | null,
  days = 7,
): PriceDay[] {
  const base = today?.modal && today.modal > 0 ? today.modal : crop.baseQuintal
  const spread = today && today.max > today.min ? today.max - today.min : Math.max(120, Math.round(base * 0.14))
  const seedBase = crop.slug.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0)

  const list: PriceDay[] = []
  for (let ago = days - 1; ago >= 0; ago -= 1) {
    const iso = isoDay(ago)
    if (ago === 0 && today && today.modal > 0) {
      list.push({ label: dayLabel(iso), iso, min: today.min, max: today.max, modal: today.modal })
      continue
    }
    // Gentle drift across the week plus a small daily swing.
    const r1 = seeded(seedBase + ago * 7.13)
    const r2 = seeded(seedBase * 1.7 + ago * 3.31)
    const drift = ((days - ago) / days - 1) * base * 0.06
    const swing = (r1 - 0.5) * base * 0.07
    const modal = Math.max(100, Math.round(base + drift + swing))
    const daySpread = Math.round(spread * (0.75 + r2 * 0.5))
    const min = Math.max(0, modal - Math.round(daySpread / 2))
    const max = modal + Math.round(daySpread / 2)
    list.push({ label: dayLabel(iso), iso, min, max, modal })
  }
  return list
}

export const SOWING_KEY_PREFIX = 'freshfarm-sowing-'
export const FOLLOW_KEY_PREFIX = 'freshfarm-follow-'
