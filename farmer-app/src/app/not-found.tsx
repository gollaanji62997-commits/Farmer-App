import Link from 'next/link'
import { Sprout, Home, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-farmer-50 via-white to-emerald-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-farmer-100 border border-farmer-200">
          <Sprout className="h-8 w-8 text-farmer-700" />
        </div>
        <p className="text-6xl font-extrabold text-farmer-700">404</p>
        <h1 className="mt-3 text-2xl font-bold text-gray-900">Page not found</h1>
        <p className="mt-2 text-sm text-gray-600">
          The page you are looking for does not exist or was moved.
        </p>
        <p className="mt-1 text-sm text-gray-500">
          మీరు వెతుకుతున్న పేజీ కనుగొనబడలేదు.
        </p>

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-farmer-800 px-5 py-3 text-sm font-semibold text-white hover:bg-farmer-900 transition-colors"
          >
            <Home className="h-4 w-4" />
            Go to Home
          </Link>
          <Link
            href="/login"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Login
          </Link>
        </div>
      </div>
    </main>
  )
}
