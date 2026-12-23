'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Sprout,
  Tractor,
  ShoppingBasket,
  Mail,
  User,
  Lock,
  MapPin,
  ArrowRight,
  Eye,
  EyeOff,
} from 'lucide-react'

type Role = 'farmer' | 'buyer'
type AuthMode = 'login' | 'signup'

type UserDb = {
  id: string
  name: string
  email: string
  password: string
  role: Role
  phone: string
  village: string
  district: string
  createdAt: string
}

type Session = { name: string; email: string; role: Role; village: string; phone?: string; district?: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const router = useRouter()
  const [role, setRole] = useState<Role>('farmer')
  const [mode, setMode] = useState<AuthMode>('login')
  const [users, setUsers] = useState<UserDb[]>([])

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [village, setVillage] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem('ff_users_db')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setUsers(parsed as UserDb[])
      } else {
        // Migrate legacy ff_accounts if present.
        const legacy = localStorage.getItem('ff_accounts')
        if (legacy) {
          const parsedLegacy = JSON.parse(legacy)
          if (Array.isArray(parsedLegacy)) {
            const migrated: UserDb[] = parsedLegacy.map((a: any, i: number) => ({
              id: `u_${Date.now()}_${i}`,
              name: a.name || '',
              email: String(a.email || '').trim().toLowerCase(),
              password: a.password || '',
              role: a.role === 'buyer' ? 'buyer' : 'farmer',
              phone: '',
              village: a.village || '',
              district: '',
              createdAt: new Date().toISOString(),
            }))
            setUsers(migrated)
            try {
              localStorage.setItem('ff_users_db', JSON.stringify(migrated))
            } catch {
              // ignore
            }
          }
        }
      }
    } catch {
      setUsers([])
    }

    // Persistent session redirect.
    try {
      const sessionRaw = localStorage.getItem('ff_user')
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw) as Session
        if (session?.role === 'buyer') router.replace('/buyer')
        else router.replace('/')
      }
    } catch {
      // ignore
    }
  }, [router])

  const resetFields = () => {
    setName('')
    setEmail('')
    setPassword('')
    setVillage('')
    setError('')
    setShowPassword(false)
  }

  const handleModeChange = (m: AuthMode) => {
    setMode(m)
    resetFields()
  }

  const handleRoleChange = (r: Role) => {
    setRole(r)
    setError('')
  }

  const saveSession = (session: Session) => {
    try {
      localStorage.setItem('ff_user', JSON.stringify(session))
    } catch {
      // ignore storage errors
    }
  }

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const trimmedName = name.trim()
    const trimmedEmail = email.trim().toLowerCase()
    const trimmedVillage = village.trim()

    if (!trimmedName) {
      setError('పేరు వేయండి (Enter your name.)')
      return
    }
    if (!trimmedEmail || !EMAIL_RE.test(trimmedEmail)) {
      setError('చెల్లుబాటు అయ్యే ఇమెయిల్ వేయండి (Enter a valid email.)')
      return
    }
    if (password.length < 6) {
      setError('పాస్‌వర్డ్ కనీసం 6 అక్షరాలు (Password must be at least 6 characters.)')
      return
    }
    if (!trimmedVillage) {
      setError('గ్రామం/నగరం వేయండి (Enter village/city.)')
      return
    }

    const exists = users.some((u) => u.email.toLowerCase() === trimmedEmail)
    if (exists) {
      setError('This email is already registered. Please Login instead / ఈ ఇమెయిల్ ఇప్పటికే నమోదు అయింది.')
      return
    }

    const newUser: UserDb = {
      id: `u_${Date.now()}`,
      name: trimmedName,
      email: trimmedEmail,
      password,
      role,
      phone: '',
      village: trimmedVillage,
      district: '',
      createdAt: new Date().toISOString(),
    }
    const next = [...users, newUser]
    setUsers(next)
    try {
      localStorage.setItem('ff_users_db', JSON.stringify(next))
    } catch {
      // ignore
    }

    saveSession({ name: trimmedName, email: trimmedEmail, role, village: trimmedVillage })
    router.replace(role === 'farmer' ? '/' : '/buyer')
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const trimmedEmail = email.trim().toLowerCase()

    if (!trimmedEmail) {
      setError('ఇమెయిల్ వేయండి (Enter your email.)')
      return
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError('చెల్లుబాటు అయ్యే ఇమెయిల్ వేయండి (Enter a valid email.)')
      return
    }
    if (!password) {
      setError('పాస్‌వర్డ్ వేయండి (Enter your password.)')
      return
    }

    const account = users.find((u) => u.email.toLowerCase() === trimmedEmail)
    if (!account) {
      setError('Email not registered / ఈ ఇమెయిల్ నమోదు కాలేదు.')
      return
    }
    if (account.password !== password) {
      setError('Incorrect password / పాస్‌వర్డ్ తప్పు.')
      return
    }
    if (account.role !== role) {
      setError('ఎంచుకున్న పాత్రకు ఈ ఖాతా లేదు (No account for selected role.)')
      return
    }

    saveSession({ name: account.name, email: account.email, role: account.role, village: account.village })
    router.replace(role === 'farmer' ? '/' : '/buyer')
  }

  const accent = role === 'farmer' ? '#16A34A' : '#2563EB'
  const focusRing =
    role === 'farmer'
      ? 'focus:border-[#16A34A] focus:ring-emerald-100'
      : 'focus:border-[#2563EB] focus:ring-blue-100'

  const inputClass = `w-full h-12 rounded-xl border border-gray-200 bg-white outline-none text-gray-900 pl-10 pr-3 focus:ring-2 ${focusRing}`

  return (
    <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-6">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: accent }}
          >
            <Sprout className="h-6 w-6" />
          </span>
          <div>
            <p className="text-lg font-extrabold text-gray-900">FreshFarm AI</p>
            <p className="text-xs text-gray-500">రైతు & కొనుగోలుదారు లాగిన్</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-5">
          <button
            type="button"
            onClick={() => handleRoleChange('farmer')}
            className={`h-12 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition border ${
              role === 'farmer'
                ? 'bg-[#16A34A] text-white border-[#16A34A] shadow'
                : 'bg-white text-gray-700 border-gray-200'
            }`}
          >
            <Tractor className="h-4 w-4" />
            రైతు (Farmer)
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange('buyer')}
            className={`h-12 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition border ${
              role === 'buyer'
                ? 'bg-[#2563EB] text-white border-[#2563EB] shadow'
                : 'bg-white text-gray-700 border-gray-200'
            }`}
          >
            <ShoppingBasket className="h-4 w-4" />
            కొనుగోలుదారు (Buyer)
          </button>
        </div>

        <div className="flex rounded-xl bg-gray-100 p-1 mb-5">
          <button
            type="button"
            onClick={() => handleModeChange('login')}
            className={`flex-1 h-10 rounded-lg text-sm font-bold transition ${
              mode === 'login' ? 'bg-white text-gray-900 shadow' : 'text-gray-500'
            }`}
          >
            Login / లాగిన్
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('signup')}
            className={`flex-1 h-10 rounded-lg text-sm font-bold transition ${
              mode === 'signup' ? 'bg-white text-gray-900 shadow' : 'text-gray-500'
            }`}
          >
            Create Account / కొత్త ఖాతా
          </button>
        </div>

        {mode === 'signup' ? (
          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="మీ పేరు (Your name)"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">Village / City</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="మీ గ్రామం/నగరం"
                  className={inputClass}
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              className="w-full h-12 rounded-full text-white font-bold shadow-lg inline-flex items-center justify-center gap-2"
              style={{ backgroundColor: accent }}
            >
              <ArrowRight className="h-5 w-5" />
              Create Account / కొత్త ఖాతా
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              className="w-full h-12 rounded-full text-white font-bold shadow-lg inline-flex items-center justify-center gap-2"
              style={{ backgroundColor: accent }}
            >
              <ArrowRight className="h-5 w-5" />
              Login / లాగిన్
            </button>
          </form>
        )}
      </div>
    </div>
  )
}