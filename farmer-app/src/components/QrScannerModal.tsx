'use client'

import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { supabase } from '@/lib/supabase'
import type { InputProduct, QRVerificationResult } from '@/types/input-store'
import { X, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react'

interface Props {
  open: boolean
  onClose: () => void
}

export default function QrScannerModal({ open, onClose }: Props) {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const [scanning, setScanning] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<QRVerificationResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const stopScanner = async () => {
    const scanner = scannerRef.current
    if (scanner && scanner.isScanning) {
      try {
        await scanner.stop()
      } catch {
        // ignore
      }
    }
    scannerRef.current = null
    setScanning(false)
  }

  useEffect(() => {
    if (!open) {
      setResult(null)
      setError(null)
      stopScanner()
      return
    }

    let cancelled = false
    const start = async () => {
      try {
        setError(null)
        setResult(null)
        const scanner = new Html5Qrcode('qr-reader-input-store')
        scannerRef.current = scanner
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          async (decodedText) => {
            const current = scannerRef.current
            if (current && current.isScanning) {
              try {
                await current.stop()
              } catch {
                // ignore
              }
            }
            setScanning(false)
            setLoading(true)
            try {
              const { data, error: err } = await supabase
                .from('input_products')
                .select('*')
                .eq('verified_qr_code', decodedText)
                .maybeSingle()
              if (err) throw err
              if (data) {
                setResult({ verified: true, product: data as InputProduct })
              } else {
                setResult({ verified: false, product: null, message: 'No matching verified product found.' })
              }
            } catch (e) {
              setResult({
                verified: false,
                product: null,
                message: e instanceof Error ? e.message : 'Verification failed',
              })
            } finally {
              setLoading(false)
            }
          },
          () => {
            // ignore scan errors
          },
        )
        if (!cancelled) setScanning(true)
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Could not start camera')
        }
      }
    }

    // small delay to ensure DOM node exists
    const timer = setTimeout(start, 50)
    return () => {
      cancelled = true
      clearTimeout(timer)
      const scanner = scannerRef.current
      if (scanner && scanner.isScanning) {
        scanner.stop().catch(() => {})
      }
      scannerRef.current = null
      setScanning(false)
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-crisp-white shadow-lg border border-mint-border p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-ink">Scan QR (నకిలీ గుర్తింపు)</h2>
          <button
            type="button"
            onClick={() => {
              stopScanner()
              onClose()
            }}
            className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-slate-border bg-crisp-white text-slate-muted"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 rounded-lg border border-red-200 p-2">{error}</p>
        )}

        {!result && (
          <div className="space-y-2">
            <div id="qr-reader-input-store" className="w-full rounded-xl overflow-hidden border border-mint-border bg-black/5" />
            {!scanning && !loading && (
              <p className="text-xs text-slate-muted text-center">
                Starting camera...
              </p>
            )}
            {loading && (
              <div className="flex items-center justify-center gap-2 text-slate-muted text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying...
              </div>
            )}
          </div>
        )}

        {result && (
          <div className="space-y-3">
            {result.verified && result.product ? (
              <div className="rounded-xl border border-mint-border bg-mint-surface p-4 space-y-2">
                <div className="flex items-center gap-2 text-leaf-green font-bold">
                  <CheckCircle2 className="h-5 w-5" />
                  Verified Original (అసలైన ఉత్పత్తి)
                </div>
                <p className="text-sm font-bold text-slate-ink">{result.product.name}</p>
                <p className="text-xs text-slate-muted">
                  {result.product.brand ? `${result.product.brand} • ` : ''}
                  {result.product.category}
                </p>
                <p className="text-xs text-slate-muted">
                  Shop: {result.product.shop_name || '—'} • {result.product.location || '—'}
                </p>
                <p className="text-xs text-slate-muted">
                  Price: ₹{result.product.price} / {result.product.unit} • Stock: {result.product.stock_count}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-red-700 font-bold">
                  <AlertTriangle className="h-5 w-5" />
                  Counterfeit Alert (నకిలీ హెచ్చరిక)
                </div>
                <p className="text-xs text-red-700">
                  {result.message || 'This QR code is not verified. Do not purchase.'}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setResult(null)
                setError(null)
              }}
              className="w-full h-10 rounded-full bg-leaf-green text-on-leaf-green text-sm font-bold"
            >
              Scan Again
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            stopScanner()
            onClose()
          }}
          className="w-full h-10 rounded-full border border-slate-border bg-crisp-white text-slate-ink text-sm font-bold"
        >
          Close
        </button>
      </div>
    </div>
  )
}