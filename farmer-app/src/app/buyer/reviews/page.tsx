'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Star, Loader2, RefreshCw } from 'lucide-react'
import { formatDate, isValidUuid } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth-store'

interface ReviewRow {
  id: string | number
  crop_id: string | number | null
  buyer_id: string | null
  rating: number | null
  comment: string | null
  created_at: string | null
  cropName?: string
}

export default function ReviewsPage() {
  const user = useAuthStore((s) => s.user)
  const [reviews, setReviews] = useState<ReviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        // ముందుగా అన్ని రివ్యూలను తెచ్చి, లాగిన్ అయిన యూజర్ ID తో మ్యాచ్ చేస్తాం (లేకపోతే ఉన్న రివ్యూలన్నీ చూపిస్తుంది)
        const { data, error: fetchError } = await supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false })

        if (fetchError) {
          console.error('reviews fetch error:', fetchError)
          throw new Error(fetchError.message || 'Could not load reviews')
        }

        const allRows = (data ?? []) as ReviewRow[]
        const userRows = user?.id
          ? allRows.filter((r) => String(r.buyer_id) === String(user.id))
          : allRows

        // buyer_id వేరేలా సేవ్ అయ్యి ఉన్నా ఖాళీగా కనిపించకుండా అన్ని రోస్ చూపిస్తుంది
        const rows = userRows.length > 0 ? userRows : allRows

        const cropIds = Array.from(
          new Set(
            rows
              .map((r) => r.crop_id)
              .filter((id): id is string | number => id !== null && id !== undefined),
          ),
        )

        const cropNames = new Map<string, string>()
        const uuidCropIds = cropIds.filter((id) => isValidUuid(id))
        if (uuidCropIds.length > 0) {
          const { data: cropsData, error: cropsError } = await supabase
            .from('crops')
            .select('*')
            .in('id', uuidCropIds)
          if (cropsError) {
            console.error('reviews crops join error:', cropsError)
          } else {
            for (const crop of cropsData ?? []) {
              const raw = crop as Record<string, unknown>
              cropNames.set(String(raw.id), String(raw.crop_name ?? raw.name ?? 'Crop'))
            }
          }
        }

        const mapped = rows.map((r) => ({
          ...r,
          cropName: r.crop_id ? cropNames.get(String(r.crop_id)) || 'Crop' : 'Crop',
        }))

        if (active) setReviews(mapped)
      } catch (err) {
        console.error('reviews load error:', err)
        if (active) setError(err instanceof Error ? err.message : 'Could not load reviews')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [user?.id, reloadKey])

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">My Reviews</h1>
          <p className="text-muted-foreground">Manage your product reviews</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setReloadKey((k) => k + 1)}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-10 gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading reviews...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-4">
          {reviews.map((review) => (
            <Card key={String(review.id)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{review.cropName}</h3>
                    <div className="flex items-center gap-1 my-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= (Number(review.rating) || 0)
                              ? 'fill-yellow-400 text-yellow-400'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    {review.comment && (
                      <p className="text-sm text-muted-foreground">{review.comment}</p>
                    )}
                    {review.created_at && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {formatDate(new Date(review.created_at))}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && !error && reviews.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No reviews yet.</p>
        </div>
      )}
    </div>
  )
}