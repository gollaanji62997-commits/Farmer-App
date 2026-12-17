'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { useAuthStore } from '@/stores/auth-store'
import { useI18nStore } from '@/stores/i18n-store'
import { useOrderStore, seedFarmer } from '@/stores/app-data-store'
import { OrderStatus } from '@/types'
import { useTeluguSpeech } from '@/hooks/useTeluguSpeech'
import {
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  CreditCard,
  Download,
  Filter,
  Search,
  Calendar,
  Banknote,
  AlertCircle,
  Volume2,
  Loader2,
} from 'lucide-react'

interface Transaction {
  id: string
  type: 'CREDIT' | 'DEBIT'
  amount: number
  description: string
  date: Date
  status: 'COMPLETED' | 'PENDING' | 'FAILED'
  orderId?: string
}

interface RazorpayCheckoutResponse {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

interface RazorpayOrder {
  id: string
  amount: number
  currency?: string
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void }
  }
}

const STORAGE_KEY_TRANSACTIONS = 'farmer_payments_transactions_v1'

function loadInitialTransactions(): Transaction[] {
  if (typeof window === 'undefined') return []
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY_TRANSACTIONS)
    if (stored) {
      const parsed = JSON.parse(stored) as (Omit<Transaction, 'date'> & { date: string })[]
      if (!Array.isArray(parsed)) return []
      return parsed.map((t) => ({ ...t, date: new Date(t.date) }))
    }
  } catch {
    // ignore read errors
  }
  return []
}

function saveTransactions(transactions: Transaction[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(transactions))
  } catch {
    // ignore write errors
  }
}

function csvCell(value: string | number): string {
  const text = String(value)
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

function generateId(): string {
  const payload = Math.random().toString(36).substring(2, 10) + Date.now().toString(36)
  return `TXN-${payload.toUpperCase()}`
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

export default function FarmerPaymentsPage() {
  const { user } = useAuthStore()
  const { lang, setLang } = useI18nStore()
  const orders = useOrderStore((s) => s.orders)
  const { speakTelugu } = useTeluguSpeech()
  const [transactions, setTransactions] = useState<Transaction[]>(loadInitialTransactions)
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false)
  const [isDepositOpen, setIsDepositOpen] = useState(false)
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [withdrawUpibanka, setWithdrawUpibanka] = useState('')
  const [withdrawLoading, setWithdrawLoading] = useState(false)
  const [withdrawSuccess, setWithdrawSuccess] = useState(false)
  const [depositAmount, setDepositAmount] = useState('')
  const [depositLoading, setDepositLoading] = useState(false)
  const [depositError, setDepositError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('all')
  const checkoutScriptRef = useRef<(HTMLScriptElement & { loaded?: boolean }) | null>(null)
  const depositCodeRef = useRef<string | null>(null)
  const mountedRef = useRef(false)

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    saveTransactions(transactions)
  }, [transactions])

  const walletBalance = transactions
    .filter((t) => t.status === 'COMPLETED')
    .reduce((acc, t) => (t.type === 'CREDIT' ? acc + t.amount : acc - t.amount), 0)

  const escrow = useMemo(() => {
    const safeOrders = Array.isArray(orders) ? orders : []
    const farmerIds = new Set([seedFarmer.id, user?.id].filter(Boolean) as string[])
    const relevant = safeOrders.filter((o: any) => {
      const items = Array.isArray(o?.items) ? o.items : []
      return items.some((i: any) => farmerIds.has(i?.farmerId))
    })
    const scoped = relevant.length > 0 ? relevant : safeOrders
    const pendingStatuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'DISPATCHED']
    const pendingEscrow = scoped
      .filter((o: any) => pendingStatuses.includes(o?.status))
      .reduce((sum: number, o: any) => sum + (Number(o?.totalAmount) || 0), 0)
    const released = scoped
      .filter((o: any) => o?.status === 'DELIVERED')
      .reduce((sum: number, o: any) => sum + (Number(o?.totalAmount) || 0), 0)
    return { pendingEscrow, released }
  }, [orders, user?.id])

  const totalBalance = walletBalance + escrow.released

  const pendingAmount =
    transactions
      .filter((t) => t.status === 'PENDING' && t.type === 'CREDIT')
      .reduce((acc, t) => acc + t.amount, 0) + escrow.pendingEscrow

  const thisMonthEarnings = transactions
    .filter(
      (t) =>
        t.type === 'CREDIT' &&
        t.status === 'COMPLETED' &&
        t.date.getMonth() === new Date().getMonth()
    )
    .reduce((acc, t) => acc + t.amount, 0)

  const totalWithdrawn = transactions
    .filter((t) => t.type === 'DEBIT' && t.status === 'COMPLETED')
    .reduce((acc, t) => acc + t.amount, 0)

  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch =
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.id.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesTab =
      activeTab === 'all' ||
      (activeTab === 'credits' && t.type === 'CREDIT') ||
      (activeTab === 'debits' && t.type === 'DEBIT') ||
      (activeTab === 'pending' && t.status === 'PENDING')
    return matchesSearch && matchesTab
  })

  async function handleCreateOrder(amountInRupees: number): Promise<RazorpayOrder> {
    setDepositError(null)
    const response = await fetch('/api/payments/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: amountInRupees }),
    })
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}))
      throw new Error(payload?.error || 'Unable to create payment order')
    }
    const order = await response.json()
    if (!order?.id) throw new Error('Unexpected order response')
    return order as RazorpayOrder
  }

  function loadCheckoutScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.Razorpay) {
        return resolve()
      }
      if (checkoutScriptRef.current?.loaded) {
        return resolve()
      }
      const script = document.createElement('script') as HTMLScriptElement & { loaded?: boolean }
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      script.onload = () => {
        script.loaded = true
        checkoutScriptRef.current = script
        resolve()
      }
      script.onerror = () => reject(new Error('Failed to load Razorpay Checkout'))
      document.body.appendChild(script)
    })
  }

  function openCheckout(order: RazorpayOrder, amountInRupees: number) {
    setDepositLoading(true)
    setDepositError(null)

    loadCheckoutScript()
      .then(() => {
        if (!window.Razorpay) {
          setDepositLoading(false)
          setDepositError('Razorpay Checkout could not be loaded.')
          return
        }
        const options = {
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '',
          amount: order.amount,
          currency: order.currency || 'INR',
          name: 'FreshFarm',
          description: 'Farm wallet top-up',
          order_id: order.id,
          handler: (response: RazorpayCheckoutResponse) => {
            setDepositLoading(false)
            verifyPayment(order.id, amountInRupees, response)
          },
          modal: {
            ondismiss: () => setDepositLoading(false),
          },
          prefill: {
            name: user?.name ?? '',
            email: user?.email ?? '',
            contact: user?.phone ?? '',
          },
          theme: { color: '#15803d' },
        }
        const rz = new window.Razorpay(options)
        rz.open()
      })
      .catch((error) => {
        setDepositLoading(false)
        setDepositError(error?.message || 'Failed to load payment popup.')
      })
  }

  async function verifyPayment(
    orderId: string,
    amountInRupees: number,
    paymentResponse: RazorpayCheckoutResponse
  ) {
    const payload = {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentResponse.razorpay_payment_id,
      razorpay_signature: paymentResponse.razorpay_signature,
    }
    const response = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const result = await response.json().catch(() => null)
    if (!result?.success) {
      depositCodeRef.current = orderId
      setDepositError('Payment verification failed. Please try again.')
      return
    }
    addCreditTransaction(orderId, amountInRupees)
  }

  function addCreditTransaction(orderId: string, amount: number) {
    if (!Number.isFinite(amount) || amount <= 0) {
      depositCodeRef.current = orderId
      setDepositError('Invalid deposit amount.')
      return
    }
    const newTransaction: Transaction = {
      id: generateId(),
      type: 'CREDIT',
      amount,
      description: `Razorpay Top-up (${orderId})`,
      date: new Date(),
      status: 'COMPLETED',
      orderId,
    }
    setTransactions((prev) => [newTransaction, ...prev])
    setDepositAmount('')
    setDepositError(null)
    setIsDepositOpen(false)
    speakTelugu(
      lang === 'te'
        ? `మీరు రూపీ రూ${amount.toLocaleString()} చెల్లించారు. ధన్యవాదాలు.`
        : `You paid ₹${amount.toLocaleString()}. Thank you.`
    )
  }

  const handleDeposit = () => {
    const amount = parseFloat(depositAmount)
    if (isNaN(amount) || amount <= 0) return
    depositCodeRef.current = null
    setDepositError(null)
    setDepositLoading(true)
    handleCreateOrder(amount)
      .then((order) => openCheckout(order, amount))
      .catch((error) => {
        setDepositLoading(false)
        setDepositError(error?.message || 'Could not create payment order.')
      })
  }

  const handleWithdraw = () => {
    const amount = parseFloat(withdrawAmount)
    if (
      isNaN(amount) ||
      amount <= 0 ||
      amount > totalBalance ||
      !withdrawUpibanka.trim()
    )
      return

    setWithdrawLoading(true)
    const newTransaction: Transaction = {
      id: generateId(),
      type: 'DEBIT',
      amount,
      description:
        lang === 'te'
          ? `నిధుల విత్‌డ్రా — ${withdrawUpibanka.trim().toUpperCase()}`
          : `Funds withdrawal — ${withdrawUpibanka.trim().toUpperCase()}`,
      date: new Date(),
      status: 'COMPLETED',
    }
    setTransactions((prev) => [newTransaction, ...prev])
    setWithdrawLoading(false)
    setWithdrawSuccess(true)
    setTimeout(() => {
      setIsWithdrawOpen(false)
      setWithdrawSuccess(false)
      setWithdrawAmount('')
      setWithdrawUpibanka('')
    }, 2000)
  }

  const handleExportCsv = () => {
    const rows = filteredTransactions.map((t) => [
      csvCell(t.id),
      csvCell(t.type),
      csvCell(t.amount),
      csvCell(t.description),
      csvCell(t.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })),
      csvCell(formatTime(t.date)),
      csvCell(t.status),
      csvCell(t.orderId ?? ''),
    ])
    const header = [
      'ID',
      'Type',
      'Amount (₹)',
      'Description',
      'Date',
      'Time',
      'Status',
      'Order ID',
    ]
    const csvRows = [header.join(','), ...rows.map((row) => row.join(','))]
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `freshfarm_payments_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'success' | 'warning' | 'destructive'> = {
      COMPLETED: 'success',
      PENDING: 'warning',
      FAILED: 'destructive',
    }
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold text-gray-900">
            {lang === 'te' ? 'చెల్లింపులు' : 'Payments'}
          </h1>
          <button
            type="button"
            onClick={() =>
              speakTelugu(
                lang === 'te'
                  ? 'మీ డిలివరీ రాబడిని చూడండి మరియు బ్యాంకు ఖాతాకు తీసుకెళ్లండి.'
                  : 'Track your earnings and manage withdrawals.'
              )
            }
            className="p-1 rounded hover:bg-gray-100 transition-colors"
            aria-label="వినండి"
            title="వినండి"
          >
            <Volume2 className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </button>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLang(lang === 'te' ? 'en' : 'te')}
            title={lang === 'te' ? 'Switch to English' : 'తెలుగులో చూడండి'}
          >
            {lang === 'te' ? 'English' : 'తెలుగు'}
          </Button>
          <Button
            variant="outline"
            onClick={() => setIsDepositOpen(true)}
            className="border-green-600 text-green-700 hover:bg-green-50"
          >
            <CreditCard className="h-4 w-4 mr-2" />
            {lang === 'te' ? 'నిధులను జోడించండి / టెస్ట్ చెల్లింపు' : 'Add Funds / Test Payment'}
          </Button>
          <Button
            onClick={() => setIsWithdrawOpen(true)}
            className="bg-farmer-600 hover:bg-farmer-700 text-white"
          >
            <Wallet className="h-4 w-4 mr-2" />
            {lang === 'te' ? 'నిధులను విత్‌డ్రా చేయండి' : 'Withdraw Funds'}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="rounded-xl border border-green-100 bg-green-50/60 px-4 py-2.5 text-xs text-green-800">
        {lang === 'te'
          ? `ఎస్క్రో వివరణ: డెలివరీ కాగానే ఆర్డర్ మొత్తం Pending (Escrow) నుండి Available బ్యాలెన్స్‌కు మారుతుంది. ఇప్పుడు విడుదలైన మొత్తం ₹${escrow.released.toLocaleString()}, ఎస్క్రోలో ఉన్నది ₹${escrow.pendingEscrow.toLocaleString()}.`
          : `Escrow note: when an order is marked Delivered, its amount moves from Pending (Escrow) to Available Balance. Released so far: ₹${escrow.released.toLocaleString()}, held in escrow: ₹${escrow.pendingEscrow.toLocaleString()}.`}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  {lang === 'te' ? 'అందుబాటులో సమతుల్యత (Available)' : 'Available Balance'}
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  ₹{totalBalance.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-green-50">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  {lang === 'te' ? 'వేచి ఉన్న మొత్తం (Escrow)' : 'Pending (Escrow)'}
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  ₹{pendingAmount.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-yellow-50">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  {lang === 'te' ? 'ఈ నెల సంపాదన' : 'This Month'}
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  ₹{thisMonthEarnings.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50">
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  {lang === 'te' ? 'మొత్తం వితించినంత' : 'Total Withdrawn'}
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  ₹{totalWithdrawn.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-purple-50">
                <Banknote className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transaction History */}
      <Card className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-lg font-bold text-gray-900">
              {lang === 'te' ? 'లాయిన్ చరిత్ర' : 'Transaction History'}
            </CardTitle>
            <p className="text-sm text-gray-500">
              {lang === 'te' ? 'మీ అన్ని చెల్లింపు లాయిన్లు' : 'All your payment transactions'}
            </p>
          </div>
          <Button variant="outline" size="sm" className="rounded-lg" onClick={handleExportCsv}>
            <Download className="h-4 w-4 mr-1" />
            {lang === 'te' ? 'ఎగుమతి చేయండి' : 'Export'}
          </Button>
        </CardHeader>
        <CardContent>
          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="credits">Credits</TabsTrigger>
              <TabsTrigger value="debits">Debits</TabsTrigger>
              <TabsTrigger value="pending">Pending</TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Transactions Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {lang === 'te' ? 'లాయిన్' : 'Transaction'}
                  </th>
                  <th className="text-left py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                    {lang === 'te' ? 'తేదీ' : 'Date'}
                  </th>
                  <th className="text-right py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {lang === 'te' ? 'మొత్తం' : 'Amount'}
                  </th>
                  <th className="text-right py-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {lang === 'te' ? 'స్థితి' : 'Status'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredTransactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2 rounded-lg ${
                            txn.type === 'CREDIT' ? 'bg-green-50' : 'bg-red-50'
                          }`}
                        >
                          {txn.type === 'CREDIT' ? (
                            <ArrowDownRight className="h-4 w-4 text-green-600" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4 text-red-600" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 text-sm">{txn.description}</p>
                          <p className="text-xs text-gray-400">{txn.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2 hidden sm:table-cell">
                      <span className="text-sm text-gray-600">
                        {txn.date.toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <span
                        className={`text-sm font-semibold ${
                          txn.type === 'CREDIT' ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {txn.type === 'CREDIT' ? '+' : '-'}
                        ₹{txn.amount.toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">{getStatusBadge(txn.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredTransactions.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <AlertCircle className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                <p>{lang === 'te' ? 'లాయిన్లు ఏమీ లేవు' : 'No transactions found'}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Withdraw Dialog */}
      <Dialog open={isWithdrawOpen} onOpenChange={setIsWithdrawOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{lang === 'te' ? 'నిధులను విత్‌డ్రా చేయండి' : 'Withdraw Funds'}</DialogTitle>
            <DialogDescription>
              {lang === 'te'
                ? 'ఫ్రెష్‌ఫార్మ్ వాలెట్ నుండి మీ బ్యాంకు ఖాతాకు లేదా UPI కు మొత్తాన్ని బదిలీ చేయండి.'
                : 'Transfer funds from your FreshFarm wallet to your bank account or UPI.'}
            </DialogDescription>
          </DialogHeader>

          {withdrawSuccess ? (
            <div className="py-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">
                {lang === 'te' ? 'విత్‌డ్రా విజయవంతం!' : 'Withdrawal Successful!'}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                ₹{parseFloat(withdrawAmount).toLocaleString()} {lang === 'te' ? 'మీ బ్యాంకు ఖాతాకు బదిలీ చేయబడింది.' : 'has been transferred to your bank account.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4 mt-4">
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                <p className="text-sm text-gray-500">Available Balance</p>
                <p className="text-2xl font-bold text-gray-900">₹{totalBalance.toLocaleString()}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="withdrawAmount">
                  {lang === 'te' ? 'విత్‌డ్రా మొత్తం (₹)' : 'Withdrawal Amount (₹)'}
                </Label>
                <Input
                  id="withdrawAmount"
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder={lang === 'te' ? 'మొత్తం రాయండి' : 'Enter amount'}
                  min="1"
                  max={totalBalance}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="withdrawUpibanka">
                  {lang === 'te' ? 'UPI ID లేదా బ్యాంకు ఖాతా' : 'UPI ID or Bank Account'}
                </Label>
                <Input
                  id="withdrawUpibanka"
                  type="text"
                  value={withdrawUpibanka}
                  onChange={(e) => setWithdrawUpibanka(e.target.value)}
                  placeholder={lang === 'te' ? 'UPI ID లేదా బ్యాంకు ఖాతా రాయండి' : 'Enter UPI ID or bank account'}
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setIsWithdrawOpen(false)}>
                  {lang === 'te' ? 'రద్దు చేయండి' : 'Cancel'}
                </Button>
                <Button
                  onClick={handleWithdraw}
                  disabled={
                    withdrawLoading ||
                    !withdrawAmount ||
                    !withdrawUpibanka.trim() ||
                    parseFloat(withdrawAmount) <= 0 ||
                    parseFloat(withdrawAmount) > totalBalance
                  }
                  className="bg-farmer-600 hover:bg-farmer-700 text-white"
                >
                  {withdrawLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      {lang === 'te' ? 'ప్రాసెసింగ్...' : 'Processing...'}
                    </>
                  ) : (
                    <>
                      <Wallet className="h-4 w-4 mr-2" />
                      {lang === 'te' ? 'విత్‌డ్రా చేయండి' : 'Withdraw'}
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Funds / Test Payment Dialog */}
      <Dialog open={isDepositOpen} onOpenChange={setIsDepositOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {lang === 'te' ? 'నిధులను జోడించండి / టెస్ట్ చెల్లింపు' : 'Add Funds / Test Payment'}
            </DialogTitle>
            <DialogDescription>
              {lang === 'te'
                ? 'రెండు రూపీలతో చెల్లింపు ప్రాసెస్‌ను పరీక్షించండి. వాస్తవ రజార్పాయ్ చెక్‌అవుట్ విండో తెరుచుకుంటుంది.'
                : 'Add funds with a test payment. The real Razorpay Checkout popup will open.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
              <p className="text-sm text-gray-500">Available Balance</p>
              <p className="text-2xl font-bold text-gray-900">₹{totalBalance.toLocaleString()}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="depositAmount">
                {lang === 'te' ? 'చెల్లింపు మొత్తం (₹)' : 'Payment Amount (₹)'}
              </Label>
              <Input
                id="depositAmount"
                type="number"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder={lang === 'te' ? 'మొత్తం రాయండి' : 'Enter amount'}
                min="1"
              />
            </div>
            {depositError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {depositError}
              </div>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsDepositOpen(false)}>
                {lang === 'te' ? 'రద్దు చేయండి' : 'Cancel'}
              </Button>
              <Button
                onClick={handleDeposit}
                disabled={
                  depositLoading ||
                  !depositAmount ||
                  parseFloat(depositAmount) <= 0
                }
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {depositLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {lang === 'te' ? 'చెల్లింపు వెనుకకు...' : 'Opening payment...'}
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4 mr-2" />
                    {lang === 'te' ? 'చెల్లింపు పంపండి' : 'Pay Now'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
