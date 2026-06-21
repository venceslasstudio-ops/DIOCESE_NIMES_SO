import type { Metadata, Viewport } from 'next'
import { ClerkProvider } from '@clerk/nextjs'
import { frFR } from '@clerk/localizations'
import { Instrument_Serif } from 'next/font/google'
import type { ReactNode } from 'react'

import { CToaster } from '@/components/contributeur/toaster'

import './c/tokens.css'

// Aligns with the parishioner layout — Payload queries are made server-side in
// children and we don't want `next build` to hang on prerender.
export const dynamic = 'force-dynamic'

// DESIGN.md v3 (B3) : pile système pour tout le texte (0 Ko téléchargé),
// Instrument Serif italique en accent display uniquement (1-2 mots).
const instrumentSerif = Instrument_Serif({
  variable: '--font-accent-c',
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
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
    statusBarStyle: 'default',
  },
  icons: {
    apple: [{ url: '/icons/icon-contributeur-180.png', sizes: '180x180' }],
    icon: [{ url: '/icons/icon-contributeur-180.png', sizes: '180x180' }],
  },
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
}

// M7/WCAG : le zoom utilisateur n'est jamais bloqué (presbytie — persona
// principal). Pas de maximumScale ni userScalable:false.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FFFFFF',
}

export default function ContributeurLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider localization={frFR} signInUrl="/c/connexion" signUpUrl="/c/connexion">
      <html lang="fr" className={instrumentSerif.variable} suppressHydrationWarning>
        <body
          style={{
            margin: 0,
            padding: 0,
            background: '#FFFFFF',
            fontFamily:
              "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, 'Segoe UI', Roboto, sans-serif",
            minHeight: '100dvh',
            color: '#18181B',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          {children}
          <CToaster />
        </body>
      </html>
    </ClerkProvider>
  )
}
