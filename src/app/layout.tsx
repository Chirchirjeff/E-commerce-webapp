import type { Metadata } from 'next'
import './globals.css'
import { Providers } from './providers'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'

export const metadata: Metadata = {
  title: {
    default: 'Quzaurban — Your Marketplace, Simplified',
    template: '%s | Quzaurban',
  },
  description: 'Shop from verified local sellers on Quzaurban — Kenya\'s multivendor marketplace.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'https://quzaurban.com'),
  openGraph: {
    siteName: 'Quzaurban',
    type: 'website',
    locale: 'en_KE',
  },
  twitter: {
    card: 'summary_large_image',
    site: '@quzaurban',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  )
}
