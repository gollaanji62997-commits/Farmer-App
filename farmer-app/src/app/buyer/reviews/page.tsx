'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Star, MessageSquare, Plus } from 'lucide-react'
import { formatDate } from '@/lib/utils'

const mockReviews = [
  { id: '1', productName: 'Organic Tomatoes', rating: 5, comment: 'Amazing quality! Fresh and flavorful.', date: '2024-03-10', qualityScore: 5, experienceScore: 5 },
  { id: '2', productName: 'Fresh Strawberries', rating: 4, comment: 'Sweet and juicy, but a few were overripe.', date: '2024-03-08', qualityScore: 4, experienceScore: 4 },
  { id: '3', productName: 'Farm Fresh Eggs', rating: 5, comment: 'Best eggs I have ever had!', date: '2024-03-05', qualityScore: 5, experienceScore: 5 },
]

export default function ReviewsPage() {
  const [reviews, setReviews] = useState(mockReviews)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [newReview, setNewReview] = useState({ productName: '', rating: 5, comment: '', qualityScore: 5, experienceScore: 5 })

  const handleSubmitReview = () => {
    setReviews([{ id: Math.random().toString(), ...newReview, date: new Date().toISOString().split('T')[0] }, ...reviews])
    setIsDialogOpen(false)
    setNewReview({ productName: '', rating: 5, comment: '', qualityScore: 5, experienceScore: 5 })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">My Reviews</h1>
          <p className="text-muted-foreground">Manage your product reviews</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Write Review</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Write a Review</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Product Name</Label>
                <input className="w-full border rounded-md p-2" value={newReview.productName} onChange={e => setNewReview({...newReview, productName: e.target.value})} placeholder="Enter product name" />
              </div>
              <div className="space-y-2">
                <Label>Rating</Label>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map(star => (
                    <button key={star} onClick={() => setNewReview({...newReview, rating: star})}>
                      <Star className={`h-6 w-6 ${star <= newReview.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Review</Label>
                <Textarea value={newReview.comment} onChange={e => setNewReview({...newReview, comment: e.target.value})} placeholder="Share your experience..." rows={4} />
              </div>
              <Button onClick={handleSubmitReview} className="w-full">Submit Review</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {(Array.isArray(reviews) ? reviews : []).map(review => (
          <Card key={review.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold">{review.productName}</h3>
                  <div className="flex items-center gap-1 my-1">
                    {[1,2,3,4,5].map(star => (
                      <Star key={star} className={`h-4 w-4 ${star <= review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">{review.comment}</p>
                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                    <span>Quality: {review.qualityScore}/5</span>
                    <span>Experience: {review.experienceScore}/5</span>
                    <span>{formatDate(review.date)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
