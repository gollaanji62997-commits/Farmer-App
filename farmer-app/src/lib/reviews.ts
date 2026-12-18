import { supabase } from '@/lib/supabase'
import { isValidUuid } from '@/lib/utils'

export interface NewReview {
  order_id: string | number
  crop_id: string | number
  farmer_id: string | number
  buyer_id: string
  rating: number
  comment: string
}

export interface ReviewStats {
  average: number
  count: number
}

function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false
  const message = error.message || ''
  return (
    error.code === '42P01' ||
    /does not exist|schema cache|could not find the table|relation .*reviews/i.test(message)
  )
}

export async function createReview(review: NewReview): Promise<void> {
  const { error } = await supabase.from('reviews').insert([review])
  if (error) {
    console.error('reviews insert error:', error)
    if (isMissingTableError(error)) {
      throw new Error('Reviews table is not set up yet.')
    }
    throw new Error(error.message || 'Could not submit review')
  }
}

export async function fetchReviewStatsByCrop(
  cropIds: (string | number)[],
): Promise<Map<string, ReviewStats>> {
  const stats = new Map<string, ReviewStats>()
  if (cropIds.length === 0) return stats

  const { data, error } = await supabase
    .from('reviews')
    .select('crop_id, rating')
    .in('crop_id', cropIds)

  if (error) {
    if (isMissingTableError(error)) {
      console.warn('reviews table not found; showing crops without ratings')
    } else {
      console.error('reviews fetch error:', error)
    }
    return stats
  }

  const totals = new Map<string, { sum: number; count: number }>()
  for (const row of data ?? []) {
    const key = String(row.crop_id ?? '')
    if (!key) continue
    const rating = Number(row.rating) || 0
    const current = totals.get(key) ?? { sum: 0, count: 0 }
    current.sum += rating
    current.count += 1
    totals.set(key, current)
  }
  totals.forEach((value, key) => {
    stats.set(key, {
      average: value.count > 0 ? value.sum / value.count : 0,
      count: value.count,
    })
  })
  return stats
}

export async function fetchFarmerReviewStats(farmerId: string): Promise<ReviewStats> {
  const empty: ReviewStats = { average: 0, count: 0 }
  if (!isValidUuid(farmerId)) return empty

  const { data, error } = await supabase
    .from('reviews')
    .select('rating')
    .eq('farmer_id', farmerId)

  if (error) {
    if (isMissingTableError(error)) {
      console.warn('reviews table not found; showing no farmer ratings')
    } else {
      console.error('farmer reviews fetch error:', error)
    }
    return empty
  }

  const rows = data ?? []
  if (rows.length === 0) return empty
  const sum = rows.reduce((total, row) => total + (Number(row.rating) || 0), 0)
  return { average: sum / rows.length, count: rows.length }
}
