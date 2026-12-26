import type { Metadata, Viewport } from 'next'
import { Inter, Noto_Sans_Telugu, Mulish, Instrument_Sans, Spline_Sans_Mono } from 'next/font/google'
import { I18nProvider } from '@/components/providers/i18n-provider'
import ServiceWorkerRegister from '@/components/common/ServiceWorkerRegister'
import InstallAppBanner from '@/components/common/InstallAppBanner'
import FreshFarmAIAgent from '@/components/FreshFarmAIAgent'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const notoTelugu = Noto_Sans_Telugu({ subsets: ['telugu'], weight: ['400', '500', '600', '700'], variable: '--font-noto-telugu' })
const mulish = Mulish({ subsets: ['latin'], variable: '--font-mulish' })
const instrumentSans = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument-sans' })
const splineSansMono = Spline_Sans_Mono({ subsets: ['latin'], variable: '--font-spline-sans-mono' })

export const metadata: Metadata = {
  title: 'FreshFarm AI — Farmer Portal',
  description: 'Fresh produce directly from local farmers to your table',
  manifest: '/manifest.json',
  applicationName: 'FreshFarm AI',
  appleWebApp: {
    capable: true,
    title: 'FreshFarm AI',
    statusBarStyle: 'default',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: '#14532D',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${notoTelugu.variable} ${mulish.variable} ${instrumentSans.variable} ${splineSansMono.variable} ${inter.className} font-sans pb-28`}>
        <I18nProvider>{children}</I18nProvider>
        <InstallAppBanner />
        <ServiceWorkerRegister />
        <FreshFarmAIAgent />
      </body>
    </html>
  )
}