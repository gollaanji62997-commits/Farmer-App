'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'

type LogoutButtonProps = {
  type: 'user' | 'admin'
  label?: string
  className?: string
}

export default function LogoutButton({ type, label, className }: LogoutButtonProps) {
  const router = useRouter()

  const handleLogout = () => {
    try {
      if (type === 'user') {
        localStorage.removeItem('ff_user')
      } else {
        localStorage.removeItem('ff_admin_session')
        localStorage.removeItem('ff_admin_email')
      }
    } catch {
      // ignore storage errors
    }
    router.replace(type === 'user' ? '/login' : '/admin/login')
  }

  const defaultLabel = type === 'user' ? 'Logout' : 'Admin Logout'

  return (
    <button
      type="button"
      onClick={handleLogout}
      className={
        className ||
        'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 transition'
      }
    >
      <LogOut className="h-4 w-4" />
      {label || defaultLabel}
    </button>
  )
}