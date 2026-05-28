import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Playfair_Display, Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'

export const dynamic = 'force-dynamic'

const playfair = Playfair_Display({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

const inter = Inter({
  variable: '--font-body',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Espace contributeur · Nîmes Sud-Ouest',
    template: '%s · Espace contributeur',
  },
  description: 'Panneau d’administration des paroisses Nîmes Sud-Ouest',
  manifest: '/manifest.json',
  appleWebApp: {
    title: 'NSO Contrib.',
    capable: true,
    statusBarStyle: 'black-translucent',
  },
  // App admin → noindex strict en permanence
  robots: { index: false, follow: false, nocache: true },
}

export const viewport: Viewport = {
  themeColor: '#1C322D',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${playfair.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
