import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { I18nProvider } from '@/components/providers/i18n-provider'
import ServiceWorkerRegister from '@/components/common/ServiceWorkerRegister'
import InstallAppBanner from '@/components/common/InstallAppBanner'
import FreshFarmAIAgent from '@/components/FreshFarmAIAgent'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Farmer App — Local Farmer Marketplace',
  description: 'Fresh produce directly from local farmers to your table',
  manifest: '/manifest.json',
  applicationName: 'Farmer App',
  appleWebApp: {
    capable: true,
    title: 'Farmer App',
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
  themeColor: '#15803d',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <I18nProvider>{children}</I18nProvider>
        <InstallAppBanner />
        <ServiceWorkerRegister />
        <FreshFarmAIAgent />
      </body>
    </html>
  )
}
