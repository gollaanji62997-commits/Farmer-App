const VERIFIED_KEY = 'freshfarm_verified_buyers'
const RATINGS_KEY = 'freshfarm_buyer_ratings'

function readSet(key: string): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

function writeSet(key: string, values: string[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(values))
  } catch {
    // ignore
  }
}

function readRatings(): Record<string, number> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(RATINGS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function writeRatings(ratings: Record<string, number>): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(RATINGS_KEY, JSON.stringify(ratings))
  } catch {
    // ignore
  }
}

export function isBuyerVerified(buyerKey: string): boolean {
  return readSet(VERIFIED_KEY).includes(String(buyerKey))
}

export function setBuyerVerified(buyerKey: string, verified: boolean): void {
  const key = String(buyerKey)
  const current = readSet(VERIFIED_KEY)
  const next = verified
    ? Array.from(new Set([...current, key]))
    : current.filter((v) => v !== key)
  writeSet(VERIFIED_KEY, next)
}

export function getBuyerRating(buyerKey: string): number | null {
  const ratings = readRatings()
  const value = ratings[String(buyerKey)]
  return typeof value === 'number' ? value : null
}

export function rateBuyer(buyerKey: string, rating: number): void {
  const ratings = readRatings()
  ratings[String(buyerKey)] = Math.max(1, Math.min(5, Math.round(rating)))
  writeRatings(ratings)
}

export function hasTimelyPayment(buyerKey: string): boolean {
  const rating = getBuyerRating(buyerKey)
  return rating !== null && rating >= 4
}
