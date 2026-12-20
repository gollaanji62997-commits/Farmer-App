import type { UserRole } from '@/types'

/** Home route for each role. Unknown roles fall back to /login. */
export function getDashboardPath(role?: string | null): string {
  switch (String(role ?? '').toUpperCase()) {
    case 'ADMIN':
      return '/admin'
    case 'FARMER':
      return '/farmer/dashboard'
    case 'BUYER':
      return '/buyer/marketplace'
    default:
      return '/login'
  }
}

/** Home screen shown right after login / app launch. */
export function getHomePath(role?: string | null): string {
  switch (String(role ?? '').toUpperCase()) {
    case 'ADMIN':
      return '/admin'
    case 'FARMER':
    case 'BUYER':
      return '/'
    default:
      return '/login'
  }
}

export function getRoleLabel(role?: string | null): string {
  switch (String(role ?? '').toUpperCase()) {
    case 'ADMIN':
      return 'Admin'
    case 'FARMER':
      return 'Farmer'
    case 'BUYER':
      return 'Buyer'
    default:
      return 'Unknown'
  }
}

export function isUserRole(value: unknown): value is UserRole {
  const role = String(value ?? '').toUpperCase()
  return role === 'ADMIN' || role === 'FARMER' || role === 'BUYER'
}
