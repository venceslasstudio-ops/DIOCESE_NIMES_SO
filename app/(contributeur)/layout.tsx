import type { Metadata, Viewport } from 'next'
import { Playfair_Display, Inter, JetBrains_Mono } from 'next/font/google'
import type { ReactNode } from 'react'

import './c/tokens.css'

// Aligns with the parishioner layout — Payload queries are made server-side in
// children and we don't want `next build` to hang on prerender.
export const dynamic = 'force-dynamic'

const playfair = Playfair_Display({
  variable: '--font-display-c',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
})

const inter = Inter({
  variable: '--font-body-c',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
})

const jetMono = JetBrains_Mono({
  variable: '--font-mono-c',
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Espace contributeur — Nîmes Sud-Ouest',
    template: '%s — Espace contributeur',
  },
  description:
    "Espace de production de l'ensemble paroissial Nîmes Sud-Ouest. Réservé aux prêtres, contributeurs, modérateurs et secrétaires.",
  manifest: '/c/manifest.webmanifest',
  appleWebApp: {
    title: 'NSO Contributeur',
    capable: true,
    statusBarStyle: 'black-translucent',
  },
  icons: {
    apple: [{ url: '/icons/icon-source-contributeur-1024.png', sizes: '1024x1024' }],
    icon: [{ url: '/icons/icon-source-contributeur-1024.png' }],
  },
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#1C322D',
}

export default function ContributeurLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${playfair.variable} ${inter.variable} ${jetMono.variable}`}
      suppressHydrationWarning
    >
      <body
        style={{
          margin: 0,
          padding: 0,
          background: '#f4efe7',
          fontFamily:
            'var(--font-body-c), Inter, -apple-system, BlinkMacSystemFont, "Helvetica Neue", system-ui, sans-serif',
          minHeight: '100dvh',
          color: '#1c322d',
          WebkitFontSmoothing: 'antialiased',
        }}
      >
        {children}
      </body>
    </html>
  )
}
