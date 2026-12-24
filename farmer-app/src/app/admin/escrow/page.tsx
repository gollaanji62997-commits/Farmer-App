'use client'

import { useEffect, useState } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Loader2, RefreshCw } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

type Tx = {
  order_id: string
  buyer_id: string | null
  farmer_id: string | null
  upi_ref_id: string | null
  escrow_amount: number
  payment_status: string
  otp_attempts: number
  otp_verified: boolean
  created_at: string | null
}

export default function AdminEscrowPage() {
  const lang = useI18nStore((s) => s.lang)
  const [rows, setRows] = useState<Tx[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionId, setActionId] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/escrow/transactions')
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) throw new Error(data?.error || 'Failed to load')
      setRows(data.transactions ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleAction = async (orderId: string, action: 'release' | 'refund') => {
    setActionId(orderId)
    try {
      const res = await fetch('/api/escrow/admin-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, action }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) throw new Error(data?.error || 'Action failed')
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setActionId(null)
    }
  }

  const heldTotal = rows
    .filter((r) => r.payment_status === 'escrow_held')
    .reduce((s, r) => s + (r.escrow_amount || 0), 0)
  const releasedTotal = rows
    .filter((r) => r.payment_status === 'released_to_farmer')
    .reduce((s, r) => s + (r.escrow_amount || 0), 0)
  const disputedRefundedCount = rows.filter(
    (r) => r.payment_status === 'refunded' || r.payment_status === 'disputed',
  ).length

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            {lang === 'te' ? 'Escrow లావాదేవీలు' : 'Escrow Transactions'}
          </h1>
          <p className="text-muted-foreground">
            {lang === 'te' ? 'అన్ని UPI Escrow ఆర్డర్లు' : 'All UPI escrow orders'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          {lang === 'te' ? 'రిఫ్రెష్' : 'Refresh'}
        </Button>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {lang === 'te' ? 'లోడ్ అవుతున్నాయి...' : 'Loading...'}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">{lang === 'te' ? 'Escrow Held' : 'Total Escrow Held'}</p>
            <p className="text-2xl font-bold">{formatCurrency(heldTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">{lang === 'te' ? 'Released' : 'Released Amount'}</p>
            <p className="text-2xl font-bold">{formatCurrency(releasedTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">{lang === 'te' ? 'Disputed/Refunded' : 'Disputed / Refunded Count'}</p>
            <p className="text-2xl font-bold">{disputedRefundedCount}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{lang === 'te' ? 'లావాదేవీల జాబితా' : 'Transactions'}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="py-2 pr-3">Order ID</th>
                  <th className="py-2 pr-3">Buyer</th>
                  <th className="py-2 pr-3">Farmer</th>
                  <th className="py-2 pr-3">UPI Ref</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">OTP</th>
                  <th className="py-2 pr-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.order_id} className="border-b">
                    <td className="py-2 pr-3 font-mono text-xs">{r.order_id}</td>
                    <td className="py-2 pr-3 text-xs">{r.buyer_id}</td>
                    <td className="py-2 pr-3 text-xs">{r.farmer_id}</td>
                    <td className="py-2 pr-3 text-xs">{r.upi_ref_id || '—'}</td>
                    <td className="py-2 pr-3">{formatCurrency(r.escrow_amount)}</td>
                    <td className="py-2 pr-3 text-xs">{r.payment_status}</td>
                    <td className="py-2 pr-3 text-xs">
                      {r.otp_verified ? 'Verified ✅' : `Attempts: ${r.otp_attempts}`}
                    </td>
                    <td className="py-2 pr-3">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={actionId === r.order_id || r.payment_status === 'released_to_farmer'}
                          onClick={() => handleAction(r.order_id, 'release')}
                        >
                          {lang === 'te' ? 'Release' : 'Release to Farmer'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-200"
                          disabled={actionId === r.order_id || r.payment_status === 'refunded'}
                          onClick={() => handleAction(r.order_id, 'refund')}
                        >
                          {lang === 'te' ? 'Refund' : 'Refund to Buyer'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && !loading && (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-muted-foreground">
                      {lang === 'te' ? 'లావాదేవీలు లేవు.' : 'No transactions.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}