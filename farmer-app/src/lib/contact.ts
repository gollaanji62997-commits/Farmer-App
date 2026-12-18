export function normalizeIndianPhone(phone?: string | null): string {
  const digits = String(phone ?? '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1)
  if (digits.length > 10) return digits.slice(-10)
  return digits
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
  const digits = normalizeIndianPhone(phone)
  if (!digits) return ''
  return `https://wa.me/91${digits}?text=${encodeURIComponent(message)}`
}

export function buildTelUrl(phone: string | null | undefined): string {
  const digits = normalizeIndianPhone(phone)
  if (!digits) return ''
  return `tel:+91${digits}`
}
