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
  tone?: 'green' | 'amber' | 'teal' | 'slate' | 'blue' | 'violet' | 'coral' | 'indigo'
  onClick?: () => void
}) {
  const tones = {
    green: 'bg-[#ECFDF5] text-[#059669]',
    amber: 'bg-[#FFFBEB] text-[#D97706]',
    teal: 'bg-[#F0FDFA] text-[#0D9488]',
    slate: 'bg-[#EFF6FF] text-[#2563EB]',
    blue: 'bg-[#EFF6FF] text-[#2563EB]',
    violet: 'bg-[#EEF2FF] text-[#4F46E5]',
    coral: 'bg-[#FFF7ED] text-[#EA580C]',
    indigo: 'bg-[#EEF2FF] text-[#4F46E5]',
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
