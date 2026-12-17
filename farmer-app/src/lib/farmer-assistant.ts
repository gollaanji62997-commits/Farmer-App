import { Order, Product } from '@/types'
import { findMandiCrop, getCropForecast, getCropMandiRange, getForecastRecommendation } from '@/lib/mandi-prices'

export interface AssistantContext {
  orders: Order[]
  products: Product[]
  farmerIds: string[]
  lang: 'en' | 'te'
}

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(value as string)
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function formatRupees(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function scopeOrders(orders: Order[], farmerIds: string[]): Order[] {
  const safeOrders = Array.isArray(orders) ? orders : []
  const ids = new Set(farmerIds.filter(Boolean))
  if (ids.size === 0) return safeOrders
  const matched = safeOrders.filter((o) => {
    const items = Array.isArray(o?.items) ? o.items : []
    return items.some((i: any) => ids.has(i?.farmerId))
  })
  return matched.length > 0 ? matched : safeOrders
}

export function getScopedFarmerOrders(orders: Order[], farmerIds: string[]): Order[] {
  return scopeOrders(orders, farmerIds)
}

function isPriceQuestion(q: string): boolean {
  return /(price|rate|mandi|market|ధర|రేటు|మండి|మార్కెట్)/i.test(q)
}

function isTodayQuestion(q: string): boolean {
  return /(today|todays|ఈరోజు|ఈ రోజు|నేటి|నేటికి)/i.test(q)
}

function isOrderWord(q: string): boolean {
  return /(order|orders|ఆర్డర్|ఆర్డర్లు|ఆర్డర్ల)/i.test(q)
}

function isRevenueWord(q: string): boolean {
  return /(revenue|income|earning|earnings|sales|turnover|రాబడి|ఆదాయం|అమ్మక|సంపాదన|టర్నోవర్)/i.test(q)
}

function isPendingWord(q: string): boolean {
  return /(pending|waiting|new order|పెండింగ్|వేచి|కొత్త ఆర్డర్)/i.test(q)
}

function isProductWord(q: string): boolean {
  return /(product|products|stock|inventory|ఉత్పత్తి|ఉత్పత్తులు|స్టాక్|పంటలు)/i.test(q)
}

export function answerFarmerQuestion(question: string, ctx: AssistantContext): string {
  const q = question.trim()
  const te = ctx.lang === 'te'
  const scoped = scopeOrders(ctx.orders, ctx.farmerIds)
  const now = new Date()

  if (!q) {
    return te
      ? 'మీ ప్రశ్నను టైప్ చేయండి లేదా మైక్ నొక్కి మాట్లాడండి.'
      : 'Type your question or press the mic button and speak.'
  }

  // 1. Mandi price lookup.
  const crop = findMandiCrop(q)
  if (crop && (isPriceQuestion(q) || crop.aliases.some((a) => q.toLowerCase().includes(a.toLowerCase())))) {
    const range = getCropMandiRange(crop)
    const forecast = getCropForecast(crop)
    const rec = getForecastRecommendation(forecast.trend, ctx.lang)
    const trendText =
      forecast.trend === 'up'
        ? te ? 'పెరుగుతోంది' : 'rising'
        : forecast.trend === 'down'
        ? te ? 'తగ్గుతోంది' : 'falling'
        : te ? 'స్థిరంగా ఉంది' : 'stable'
    if (te) {
      return `${crop.teName} (${crop.name}) మండి ధర ఈరోజు ${formatRupees(range.min)} – ${formatRupees(range.max)} ప్రతి క్వింటాల్. ధర ధోరణి: ${trendText} (7 రోజుల్లో ${forecast.changePercent > 0 ? '+' : ''}${forecast.changePercent}%). సలహా: ${rec}`
    }
    return `${crop.name} mandi price today is ${formatRupees(range.min)} – ${formatRupees(range.max)} per quintal. Trend: ${trendText} (${forecast.changePercent > 0 ? '+' : ''}${forecast.changePercent}% over 7 days). Tip: ${rec}`
  }

  // 2. Today's orders.
  if (isOrderWord(q) && isTodayQuestion(q)) {
    const todayOrders = scoped.filter((o) => isSameDay(toDate(o.createdAt), now))
    const totalValue = todayOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0)
    if (te) {
      return `ఈరోజు మీకు ${todayOrders.length} ఆర్డర్(లు) వచ్చాయి. మొత్తం విలువ ${formatRupees(totalValue)}.`
    }
    return `You have ${todayOrders.length} order(s) today. Total value: ${formatRupees(totalValue)}.`
  }

  // 3. Pending or new orders.
  if (isOrderWord(q) && isPendingWord(q)) {
    const pending = scoped.filter((o) => o.status === 'PENDING')
    if (te) {
      return `ప్రస్తుతం ${pending.length} కొత్త (పెండింగ్) ఆర్డర్(లు) వేచి ఉన్నాయి. వాటిని ఆర్డర్ల పేజీలో ధృవీకరించండి.`
    }
    return `You have ${pending.length} new (pending) order(s) waiting. Confirm them on the Orders page.`
  }

  // 4. Revenue.
  if (isRevenueWord(q)) {
    const valid = scoped.filter((o) => o.status !== 'CANCELLED')
    const total = valid.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0)
    const delivered = valid
      .filter((o) => o.status === 'DELIVERED')
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0)
    const pending = valid
      .filter((o) => o.status === 'PENDING' || o.status === 'CONFIRMED' || o.status === 'DISPATCHED')
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0)
    if (te) {
      return `మీ మొత్తం ఆర్డర్ రాబడి ${formatRupees(total)}. అందులో డెలివరీ అయిన మొత్తం ${formatRupees(delivered)}, ఎస్క్రోలో ఉన్న మొత్తం ${formatRupees(pending)}.`
    }
    return `Your total order revenue is ${formatRupees(total)}. Delivered: ${formatRupees(delivered)}. In escrow (not yet delivered): ${formatRupees(pending)}.`
  }

  // 5. Products and stock.
  if (isProductWord(q)) {
    const products = Array.isArray(ctx.products) ? ctx.products : []
    const lowStock = products.filter((p) => Number(p.quantityStock) <= 10).length
    if (te) {
      return `మీ జాబితాలో ${products.length} ఉత్పత్తులు ఉన్నాయి. అందులో ${lowStock} ఉత్పత్తుల స్టాక్ తక్కువగా (10 లేదా తక్కువ) ఉంది.`
    }
    return `You have ${products.length} product(s) listed. ${lowStock} product(s) have low stock (10 or fewer).`
  }

  // 6. General order summary.
  if (isOrderWord(q)) {
    const pending = scoped.filter((o) => o.status === 'PENDING').length
    const confirmed = scoped.filter((o) => o.status === 'CONFIRMED').length
    const shipped = scoped.filter((o) => o.status === 'DISPATCHED').length
    const delivered = scoped.filter((o) => o.status === 'DELIVERED').length
    if (te) {
      return `మొత్తం ${scoped.length} ఆర్డర్లు: పెండింగ్ ${pending}, ధృవీకరించినవి ${confirmed}, పంపినవి ${shipped}, డెలివరీ అయినవి ${delivered}.`
    }
    return `Total ${scoped.length} order(s): ${pending} pending, ${confirmed} confirmed, ${shipped} shipped, ${delivered} delivered.`
  }

  // 7. Greeting.
  if (/^(hi|hello|hey|namaste|నమస్తే|నమస్కారం|హలో)\b/i.test(q) || /^(నమస్తే|నమస్కారం|హలో)/.test(q)) {
    return te
      ? 'నమస్తే! నేను మీ రైతు సహాయకుడిని. ఆర్డర్లు, రాబడి, మండి ధరలు గురించి అడగండి.'
      : 'Hello! I am your farmer assistant. Ask me about orders, revenue or mandi prices.'
  }

  // 8. Fallback with examples.
  return te
    ? 'ఈ ప్రశ్నకు సమాధానం దొరకలేదు. ఉదా: "ఈరోజు నా ఆర్డర్లు ఎన్ని?", "మొత్తం రాబడి ఎంత?", "టమాటా ధర ఎంత?"'
    : 'I could not find an answer for that. Try: "How many orders today?", "What is my total revenue?", "Tomato price today?"'
}

export const ASSISTANT_SUGGESTIONS_EN = [
  'How many orders today?',
  'What is my total revenue?',
  'Tomato price today?',
  'Pending orders?',
]

export const ASSISTANT_SUGGESTIONS_TE = [
  'ఈరోజు నా ఆర్డర్లు ఎన్ని?',
  'మొత్తం రాబడి ఎంత?',
  'టమాటా ధర ఎంత?',
  'పెండింగ్ ఆర్డర్లు ఎన్ని?',
]
