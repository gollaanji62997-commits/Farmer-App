import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Privacy Policy — Farmer App',
  description: 'How Farmer App collects, uses and protects your personal data.',
}

const sections = [
  {
    title: '1. Information We Collect',
    body: 'We collect the details you provide when you register or use the app: your name, email address, mobile number, role (farmer, buyer or admin), delivery address, and the product or order details you add. We also process photos you upload for crop diagnosis and basic device information needed to run the app.',
  },
  {
    title: '2. How We Use Your Information',
    body: 'We use your information to create and manage your account, connect farmers and buyers, process orders, show weather and market price information, provide crop advisory, and send service messages such as password reset emails or order updates.',
  },
  {
    title: '3. Payments',
    body: 'Online payments are handled by Razorpay. Card and UPI details are entered on the payment provider’s secure checkout page. We do not store your full card or bank details on our servers.',
  },
  {
    title: '4. Location and Weather',
    body: 'The weather feature uses location coordinates to request forecasts from Open-Meteo. The app stores your selected location on your device unless you change it.',
  },
  {
    title: '5. Data Sharing',
    body: 'We share only the information needed for a transaction: for example, your name and delivery address are shown to the farmer for an order, and your phone number can be used for WhatsApp or call contact about an order. We do not sell your personal data.',
  },
  {
    title: '6. Data Storage and Security',
    body: 'Your account data is stored on Supabase with access rules that limit who can read or change it. We use reasonable technical measures to protect your data, but no system is completely secure.',
  },
  {
    title: '7. Your Rights',
    body: 'You can view and update your profile in the app, and you can contact us to request correction or deletion of your account and personal data.',
  },
  {
    title: '8. Children',
    body: 'The app is intended for farmers, buyers and other adults. It is not directed to children under 13 years of age.',
  },
  {
    title: '9. Changes to This Policy',
    body: 'We may update this policy from time to time. The updated version will be posted on this page with a new effective date.',
  },
  {
    title: '10. Contact Us',
    body: 'For any privacy question or request, contact us at support@farmerapp.com or +91 98765 43210.',
  },
]

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-farmer-700 hover:text-farmer-800 mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <div className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-farmer-100">
              <ShieldCheck className="h-6 w-6 text-farmer-700" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Privacy Policy</h1>
              <p className="text-sm text-gray-500">Effective date: 19 December 2026</p>
            </div>
          </div>

          <p className="mt-4 text-sm text-gray-600 leading-relaxed">
            Farmer App respects your privacy. This policy explains what data we collect, why we
            collect it, and how we protect it when you use our web and mobile app.
          </p>

          <div className="mt-6 space-y-5">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-base font-semibold text-gray-900">{section.title}</h2>
                <p className="mt-1 text-sm text-gray-600 leading-relaxed">{section.body}</p>
              </section>
            ))}
          </div>

          <p className="mt-8 text-xs text-gray-400">
            Also available in Telugu in the app help section. For questions, contact
            support@farmerapp.com.
          </p>
        </div>
      </div>
    </main>
  )
}
