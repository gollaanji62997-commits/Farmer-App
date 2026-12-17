import Link from 'next/link'
import { WifiOff, Sprout } from 'lucide-react'

export const metadata = {
  title: 'Offline — FreshFarm',
  description: 'You are offline. FreshFarm still works with local data.',
}

export default function OfflinePage() {
  return (
    <main className="min-h-screen bg-[#f8fafc] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <WifiOff className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center justify-center gap-2">
          <Sprout className="h-5 w-5 text-emerald-600" />
          You are offline / మీరు ఆఫ్‌లైన్‌లో ఉన్నారు
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          This page is a fallback. FreshFarm saves your products, orders and settings on this device.
          Reconnect to load fresh pages.
        </p>
        <p className="mt-2 text-sm text-slate-600">
          ఇది ఆఫ్‌లైన్ ఫాల్‌బ్యాక్ పేజీ. మీ ఉత్పత్తులు, ఆర్డర్లు మరియు సెట్టింగ్స్ ఈ పరికరంలో సేవ్ అయి ఉంటాయి.
          పేజీలు తిరిగి తెరవడానికి ఇంటర్నెట్‌కు కనెక్ట్ అవ్వండి.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/farmer/dashboard"
            className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Open Dashboard
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Home / హోమ్
          </Link>
        </div>
      </div>
    </main>
  )
}
