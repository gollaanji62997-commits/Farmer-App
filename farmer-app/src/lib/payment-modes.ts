export type PaymentMode = 'cash_farm_gate' | 'bank_upi_before_loading' | 'advance_token'

export interface PaymentModeOption {
  value: PaymentMode
  labelEn: string
  labelTe: string
}

export const PAYMENT_MODE_OPTIONS: PaymentModeOption[] = [
  { value: 'cash_farm_gate', labelEn: 'Cash at Farm Gate (recommended)', labelTe: 'పొలం దగ్గరే క్యాష్ (సిఫారసు)' },
  { value: 'bank_upi_before_loading', labelEn: 'Bank / UPI Before Loading', labelTe: 'లోడ్ ఎక్కే ముందు UPI/బ్యాంక్' },
  { value: 'advance_token', labelEn: 'Advance Token (₹500–₹1,000)', labelTe: 'చిన్న అడ్వాన్స్ టోకెన్ (₹500–₹1,000)' },
]

export function paymentModeLabel(mode: PaymentMode, lang: string): string {
  const opt = PAYMENT_MODE_OPTIONS.find((o) => o.value === mode)
  if (!opt) return mode
  return lang === 'te' ? opt.labelTe : opt.labelEn
}

export interface BidRecord {
  id: string
  lotId: string
  lotTitle: string
  type: 'bid' | 'buy'
  paymentMode: PaymentMode
  createdAt: string
}

const STORAGE_KEY = 'freshfarm_bid_records'

export function loadBidRecords(): BidRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as BidRecord[]) : []
  } catch {
    return []
  }
}

export function saveBidRecord(record: BidRecord): void {
  if (typeof window === 'undefined') return
  try {
    const existing = loadBidRecords()
    existing.unshift(record)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(existing.slice(0, 50)))
  } catch {
    // ignore
  }
}
