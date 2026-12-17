'use client'

import { useEffect } from 'react'
import { CheckCircle, Info, AlertTriangle, XCircle, X } from 'lucide-react'
import { useToastStore, ToastItem } from '@/stores/toast-store'

function ToastCard({ toast }: { toast: ToastItem }) {
  const removeToast = useToastStore((s) => s.removeToast)

  useEffect(() => {
    const timer = window.setTimeout(() => removeToast(toast.id), 4200)
    return () => window.clearTimeout(timer)
  }, [toast.id, removeToast])

  const colors: Record<ToastItem['type'], string> = {
    success: 'border-green-200 bg-white',
    info: 'border-blue-200 bg-white',
    warning: 'border-amber-200 bg-white',
    error: 'border-red-200 bg-white',
  }
  const iconColors: Record<ToastItem['type'], string> = {
    success: 'text-green-600',
    info: 'text-blue-600',
    warning: 'text-amber-600',
    error: 'text-red-600',
  }
  const Icon =
    toast.type === 'success'
      ? CheckCircle
      : toast.type === 'error'
      ? XCircle
      : toast.type === 'warning'
      ? AlertTriangle
      : Info

  return (
    <div
      role="status"
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border shadow-lg px-4 py-3 max-w-sm ${colors[toast.type]}`}
    >
      <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${iconColors[toast.type]}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-gray-900">{toast.title}</p>
        {toast.description && <p className="text-xs text-gray-600 mt-0.5 break-words">{toast.description}</p>}
      </div>
      <button
        type="button"
        onClick={() => removeToast(toast.id)}
        className="shrink-0 p-1 rounded hover:bg-gray-100 text-gray-400"
        aria-label="Close notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts)
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none print:hidden">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </div>
  )
}
