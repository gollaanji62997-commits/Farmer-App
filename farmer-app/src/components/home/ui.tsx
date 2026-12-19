'use client'

import type { LucideIcon } from 'lucide-react'

export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={`rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.06)] ${className}`}
    >
      {children}
    </div>
  )
}

export function SectionHeading({
  title,
  action,
}: {
  title: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2 px-1">
      <h2 className="text-base font-extrabold tracking-tight text-gray-900">{title}</h2>
      {action}
    </div>
  )
}

export function ActionCard({
  icon: Icon,
  title,
  subtitle,
  tone = 'green',
  onClick,
}: {
  icon: LucideIcon
  title: string
  subtitle: string
  tone?: 'green' | 'amber' | 'teal' | 'slate' | 'blue' | 'violet'
  onClick?: () => void
}) {
  const tones = {
    green: 'bg-emerald-100 text-[#15803D]',
    amber: 'bg-amber-100 text-amber-700',
    teal: 'bg-teal-100 text-teal-700',
    slate: 'bg-green-100 text-green-800',
    blue: 'bg-teal-100 text-teal-700',
    violet: 'bg-green-100 text-green-800',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[132px] flex-col items-start justify-between rounded-2xl border border-emerald-100 bg-white p-4 text-left shadow-sm transition hover:shadow-md active:scale-[0.99]"
    >
      <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon className="h-6 w-6" />
      </span>
      <span className="mt-3 block">
        <span className="block text-sm font-bold leading-tight text-gray-900">{title}</span>
        <span className="mt-1 block text-xs leading-snug text-gray-500">{subtitle}</span>
      </span>
    </button>
  )
}
