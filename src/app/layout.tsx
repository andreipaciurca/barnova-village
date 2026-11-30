import './globals.css'
import './site.css'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { ThemeProvider } from '@/components/ThemeProvider'
import { Analytics } from '@vercel/analytics/next'

// latin-ext is required for the Romanian letters ș, ț, ă and î.
const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-inter',
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://barnova.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Comuna Bârnova, portal neoficial',
  description: 'Portal neoficial al comunei Bârnova, județul Iași: anunțuri, conducere locală, servicii și date deschise.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Comuna Bârnova, portal neoficial',
    description: 'Anunțuri, conducere locală, servicii și date deschise despre comuna Bârnova.',
    locale: 'ro_RO',
    type: 'website',
  },
  icons: { icon: '/favicon.ico', apple: '/apple-touch-icon.png' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f1f3f8' },
    { media: '(prefers-color-scheme: dark)', color: '#060a17' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" className={inter.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}
