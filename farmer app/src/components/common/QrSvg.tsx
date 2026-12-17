'use client'

import { useMemo } from 'react'
import { encodeQr, qrToPath } from '@/lib/qr'

interface QrSvgProps {
  value: string
  size?: number
  className?: string
  title?: string
}

export function QrSvg({ value, size = 200, className, title }: QrSvgProps) {
  const matrix = useMemo(() => {
    try {
      return encodeQr(value)
    } catch {
      return null
    }
  }, [value])

  if (!matrix) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 text-center text-xs text-gray-500 ${className ?? ''}`}
        style={{ width: size, height: size }}
      >
        QR code is not available for this value.
      </div>
    )
  }

  const count = matrix.length
  const margin = 4
  const total = count + margin * 2
  const path = qrToPath(matrix)

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={title ?? 'QR code'}
      className={className}
    >
      {title ? <title>{title}</title> : null}
      <rect width={total} height={total} fill="#ffffff" />
      <path transform={`translate(${margin} ${margin})`} d={path} fill="#111827" />
    </svg>
  )
}

export default QrSvg
