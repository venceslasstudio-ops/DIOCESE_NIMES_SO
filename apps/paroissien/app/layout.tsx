import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Paroisse Nîmes Sud-Ouest',
  description: 'La vie des 5 paroisses catholiques de Nîmes Sud-Ouest',
  manifest: '/manifest.json',
  appleWebApp: {
    title: 'Diocèse NSO',
    capable: true,
    statusBarStyle: 'black-translucent',
  },
  robots: { index: false, follow: false, nocache: true },
}

export const viewport: Viewport = {
  themeColor: '#F8FAF5',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  )
}
