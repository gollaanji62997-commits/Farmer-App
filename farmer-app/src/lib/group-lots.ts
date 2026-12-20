export interface PoolContribution {
  farmerName: string
  quantity: number
}

export interface PoolLot {
  id: string
  crop: string
  village: string
  targetQuantity: number
  unit: string
  closingDate: string
  contributions: PoolContribution[]
  createdAt: string
}

const STORAGE_KEY = 'freshfarm_pool_lots'

export function loadPoolLots(): PoolLot[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as PoolLot[]) : []
  } catch {
    return []
  }
}

function savePoolLots(lots: PoolLot[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lots))
  } catch {
    // ignore
  }
}

export function createPoolLot(input: Omit<PoolLot, 'id' | 'contributions' | 'createdAt'>): PoolLot {
  const lot: PoolLot = {
    id: `pool-${Date.now()}`,
    crop: input.crop,
    village: input.village,
    targetQuantity: input.targetQuantity,
    unit: input.unit,
    closingDate: input.closingDate,
    contributions: [],
    createdAt: new Date().toISOString(),
  }
  const lots = loadPoolLots()
  lots.unshift(lot)
  savePoolLots(lots)
  // Best-effort Supabase persist.
  void persistPoolLotToSupabase(lot)
  return lot
}

export function joinPoolLot(lotId: string, farmerName: string, quantity: number): PoolLot | null {
  const lots = loadPoolLots()
  const idx = lots.findIndex((l) => l.id === lotId)
  if (idx === -1) return null
  lots[idx].contributions.push({ farmerName, quantity })
  savePoolLots(lots)
  return lots[idx]
}

export function totalPooled(lot: PoolLot): number {
  return lot.contributions.reduce((sum, c) => sum + (Number(c.quantity) || 0), 0)
}

async function persistPoolLotToSupabase(lot: PoolLot): Promise<void> {
  try {
    const { supabase } = await import('@/lib/supabase')
    await supabase.from('pool_lots').insert({
      id: lot.id,
      crop: lot.crop,
      village: lot.village,
      target_quantity: lot.targetQuantity,
      unit: lot.unit,
      closing_date: lot.closingDate,
      created_at: lot.createdAt,
    })
  } catch {
    // fallback already saved locally
  }
}
