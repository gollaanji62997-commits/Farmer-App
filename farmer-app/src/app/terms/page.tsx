import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, FileText } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Terms & Conditions — Farmer App',
  description: 'The rules for using Farmer App as a farmer, buyer or admin.',
}

const sections = [
  {
    title: '1. Acceptance of Terms',
    body: 'By creating an account or using Farmer App, you agree to these Terms & Conditions. If you do not agree, please do not use the app.',
  },
  {
    title: '2. Who Can Use the App',
    body: 'The app is for farmers who list produce, buyers who purchase produce, and admins who manage the platform. You must give correct details when you register and keep your login details private.',
  },
  {
    title: '3. Listings and Orders',
    body: 'Farmers are responsible for the accuracy of their product listings, including quantity, price, quality and availability. Buyers are responsible for correct delivery details. An order is a direct agreement between the buyer and the farmer. Farmer App helps connect them but is not a party to the sale.',
  },
  {
    title: '4. Payments',
    body: 'Online payments are processed by Razorpay. Cash on Delivery is paid directly to the farmer on delivery. Prices are shown in Indian Rupees (INR). Refunds and cancellations are handled between the buyer and the farmer unless the law requires otherwise.',
  },
  {
    title: '5. Crop Advice and Weather Information',
    body: 'AI leaf diagnosis, weather alerts and mandi prices are provided for general guidance only. They may be delayed or inaccurate. Always confirm with a local agriculture officer before spraying any chemical or making a major farming decision.',
  },
  {
    title: '6. Acceptable Use',
    body: 'Do not use the app to post false listings, spam, abusive content or illegal products. Do not try to break, hack or overload the service. We may remove content or suspend accounts that break these rules.',
  },
  {
    title: '7. Reviews and Messages',
    body: 'You are responsible for the reviews and messages you post. Do not share personal or abusive content. We may remove content that breaks these terms.',
  },
  {
    title: '8. Limitation of Liability',
    body: 'We try to keep the app available and correct, but we do not guarantee that it will be free of errors or interruptions. Farmer App is not liable for losses caused by crop failure, price changes, delivery delays or deals between users.',
  },
  {
    title: '9. Changes to These Terms',
    body: 'We may update these terms from time to time. The updated version will be posted on this page with a new effective date.',
  },
  {
    title: '10. Contact Us',
    body: 'For any question about these terms, contact us at support@farmerapp.com or +91 98765 43210.',
  },
]

export default function TermsPage() {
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
              <FileText className="h-6 w-6 text-farmer-700" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Terms & Conditions</h1>
              <p className="text-sm text-gray-500">Effective date: 19 December 2026</p>
            </div>
          </div>

          <p className="mt-4 text-sm text-gray-600 leading-relaxed">
            These terms explain the rules for using Farmer App. Please read them before you use
            the app.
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
            For questions, contact support@farmerapp.com.
          </p>
        </div>
      </div>
    </main>
  )
}
