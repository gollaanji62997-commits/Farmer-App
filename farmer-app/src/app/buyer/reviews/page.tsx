'use client'

import { useEffect, useState } from 'react'
import { Star, Loader2, RefreshCw, Trash2 } from 'lucide-react'
import { isValidUuid } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth-store'

function isDelivered(status: unknown) {
  return String(status ?? '').toLowerCase().includes('deliver')
}

function shortCode(order: any) {
  if (order?.order_code) return `#${order.order_code}`
  return `#FF-2026-${String(order?.id ?? '').slice(-4).toUpperCase()}`
}

export default function ReviewsPage() {
  const user = useAuthStore((s) => s.user)
  const [reviews, setReviews] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [crops, setCrops] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)

  const buyerId = user?.id || (() => {
    try {
      const raw = localStorage.getItem('ff_user')
      if (raw) {
        const p = JSON.parse(raw)
        return p?.id || p?.phone || p?.email || p?.name
      }
    } catch {}
    return null
  })()

  const loadReviewsData = async () => {
    setLoading(true)
    setError(null)
    try {
      let reviewQuery = supabase.from('reviews').select('*').order('created_at', { ascending: false })
      if (buyerId) reviewQuery = reviewQuery.eq('buyer_id', buyerId)
      const { data: reviewData, error: reviewError } = await reviewQuery
      if (reviewError) throw new Error(reviewError.message || 'Could not load reviews')

      let orderQuery = supabase.from('orders').select('*').order('created_at', { ascending: false })
      if (buyerId) orderQuery = orderQuery.eq('buyer_id', buyerId)
      const { data: orderData } = await orderQuery

      const cropIds = Array.from(new Set((reviewData ?? []).map((r: any) => r.crop_id).filter(Boolean)))
      const uuidCropIds = cropIds.filter((id) => isValidUuid(id))
      let cropData: any[] = []
      if (uuidCropIds.length > 0) {
        const { data } = await supabase.from('crops').select('id, crop_name, image_url').in('id', uuidCropIds)
        cropData = data ?? []
      }

      setReviews(reviewData ?? [])
      setOrders(orderData ?? [])
      setCrops(cropData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load reviews')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadReviewsData()
  }, [buyerId])

  const submitReview = async () => {
    if (rating < 1 || !editing) return
    setSaving(true)
    try {
      if (editing.reviewId) {
        await supabase.from('reviews').update({ rating, comment }).eq('id', editing.reviewId)
      } else {
        await supabase.from('reviews').insert({
          order_id: editing.orderId,
          crop_id: editing.cropId,
          farmer_id: editing.farmerId,
          buyer_id: buyerId,
          rating,
          comment,
        })
      }
      setModalOpen(false)
      setEditing(null)
      await loadReviewsData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save review')
    } finally {
      setSaving(false)
    }
  }

  const deleteReview = async (reviewId: any) => {
    try {
      await supabase.from('reviews').delete().eq('id', reviewId)
      await loadReviewsData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete review')
    }
  }

  const cropById = (id: any) => crops.find((c) => String(c.id) === String(id))
  const orderById = (id: any) => orders.find((o) => String(o.id) === String(id))

  const reviewedOrderIds = new Set(reviews.map((r) => String(r.order_id)))
  const pendingOrders = orders.filter((o) => isDelivered(o.status) && !reviewedOrderIds.has(String(o.id)))

  const openNewReview = (order: any) => {
    setEditing({
      type: 'new',
      orderId: order.id,
      cropId: order.crop_id,
      farmerId: order.farmer_id,
      cropName: order.crop_name || order.crop || 'Crop',
    })
    setRating(0)
    setComment('')
    setModalOpen(true)
  }

  const openEditReview = (review: any) => {
    setEditing({
      type: 'edit',
      reviewId: review.id,
      orderId: review.order_id,
      cropId: review.crop_id,
      farmerId: review.farmer_id,
      cropName: cropById(review.crop_id)?.crop_name || 'Crop',
    })
    setRating(Number(review.rating) || 0)
    setComment(review.comment || '')
    setModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-[#F4F7F5] pb-24">
      <header className="sticky top-0 z-30 bg-[#1B4D3E] text-white">
        <div className="flex items-center justify-between px-4 py-3 max-w-3xl mx-auto">
          <p className="text-base font-bold">My Reviews</p>
          <button type="button" onClick={() => void loadReviewsData()} className="h-9 px-3 rounded-full border border-white/30 text-xs font-bold">
            Refresh
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {loading && (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 text-center text-gray-500 text-sm">
            Loading reviews...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-red-200 text-center text-red-600 text-sm">
            {error}
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Pending reviews */}
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-gray-900">Pending Reviews</h2>
              {pendingOrders.length === 0 && (
                <p className="text-xs text-gray-500">No pending reviews.</p>
              )}
              {pendingOrders.map((order) => (
                <div key={order.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-gray-900">{shortCode(order)}</p>
                    <p className="text-xs text-gray-500 truncate">{order.crop_name || order.crop || 'Crop'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewReview(order)}
                    className="shrink-0 h-9 px-3 rounded-full bg-[#1B4D3E] text-white text-xs font-bold"
                  >
                    Review
                  </button>
                </div>
              ))}
            </section>

            {/* Submitted reviews */}
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-gray-900">Submitted Reviews</h2>
              {reviews.length === 0 && (
                <p className="text-xs text-gray-500">No reviews yet.</p>
              )}
              {reviews.map((review) => {
                const crop = cropById(review.crop_id)
                const order = orderById(review.order_id)
                return (
                  <div key={review.id} className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 flex gap-3">
                    <div className="h-14 w-14 rounded-lg bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {crop?.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={crop.image_url} alt={crop.crop_name} className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-2xl">🌾</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-extrabold text-gray-900">{crop?.crop_name || review.cropName || 'Crop'}</p>
                      {order && <p className="text-[10px] text-gray-400">{shortCode(order)}</p>}
                      <div className="flex items-center gap-0.5 my-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star key={star} className={`h-4 w-4 ${star <= (Number(review.rating) || 0) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                        ))}
                      </div>
                      {review.comment && <p className="text-xs text-gray-600">{review.comment}</p>}
                      <div className="flex gap-2 mt-2">
                        <button type="button" onClick={() => openEditReview(review)} className="text-xs font-bold text-[#1B4D3E]">Edit</button>
                        <button type="button" onClick={() => void deleteReview(review.id)} className="text-xs font-bold text-red-600 inline-flex items-center gap-1">
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </section>
          </>
        )}
      </main>

      {/* Bottom-sheet review modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40">
          <div className="w-full max-w-md rounded-t-2xl bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-gray-900">{editing?.type === 'edit' ? 'Edit Review' : 'Write Review'}</p>
              <button type="button" onClick={() => setModalOpen(false)} className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-gray-200">✕</button>
            </div>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} type="button" onClick={() => setRating(star)} className="text-3xl">
                  {star <= rating ? '★' : '☆'}
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write your review..."
              className="w-full h-24 rounded-xl border border-gray-200 px-3 py-2 text-gray-900 text-sm"
            />
            <button
              type="button"
              onClick={() => void submitReview()}
              disabled={saving || rating < 1}
              className="w-full h-12 rounded-full bg-[#1B4D3E] text-white font-bold disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Submit'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
