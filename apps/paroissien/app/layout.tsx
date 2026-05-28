import type { Metadata, Viewport } from 'next'
import { Playfair_Display } from 'next/font/google'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import type { ReactNode } from 'react'

import { getBranding } from '../lib/data/get-branding'
import { BottomNav } from '../components/navbar/bottom-nav'
import './globals.css'

// Force dynamic rendering : le layout fait des queries Supabase à chaque render.
// Cohérent avec le repo principal — voir CLAUDE.md (section API et données).
export const dynamic = 'force-dynamic'

const playfair = Playfair_Display({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
})

const HEX_RE = /^#[0-9a-fA-F]{6}$/

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding().catch(() => null)
  const appName = branding?.appName ?? 'Paroisse Nîmes Sud-Ouest'
  const description =
    branding?.metaDescription ?? 'Paroisse Nîmes Sud-Ouest — communauté des 5 paroisses catholiques'
  const ogImage = branding?.ogDefaultImageUrl ?? undefined
  const isProduction = process.env.NEXT_PUBLIC_ENVIRONMENT === 'production'

  return {
    title: { default: appName, template: `%s — ${appName}` },
    description,
    manifest: '/manifest.json',
    appleWebApp: {
      title: 'Diocèse NSO',
      capable: true,
      statusBarStyle: 'black-translucent',
    },
    robots: isProduction
      ? { index: true, follow: true }
      : { index: false, follow: false, nocache: true },
    openGraph: {
      title: appName,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#F8FAF5',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const branding = await getBranding().catch(() => null)

  const primaryOverride =
    branding?.colorPrimaryOverride && HEX_RE.test(branding.colorPrimaryOverride)
      ? branding.colorPrimaryOverride
      : null
  const accentOverride =
    branding?.colorAccentOverride && HEX_RE.test(branding.colorAccentOverride)
      ? branding.colorAccentOverride
      : null

  const overrideCss =
    primaryOverride || accentOverride
      ? `:root{${primaryOverride ? `--color-primary:${primaryOverride};` : ''}${
          accentOverride ? `--color-accent:${accentOverride};` : ''
        }}`
      : null

  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${playfair.variable} ${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        {/* Anti-flash dark mode — lit le cookie aura_theme (non-HttpOnly).
            Script inline minimaliste pour éviter un flash de couleur. */}
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(function(){var c=document.cookie.match(/aura_theme=([^;.]+)/),v=c?c[1]:'auto';if(v==='auto')v=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';var h=document.documentElement;h.dataset.theme=v;h.classList.toggle('dark',v==='dark')})()`,
          }}
        />
        {overrideCss ? <style dangerouslySetInnerHTML={{ __html: overrideCss }} /> : null}
      </head>
      <body className="antialiased">
        <main
          id="main-content"
          tabIndex={-1}
          className="paroissien-scroll"
          style={{ minHeight: '100vh' }}
        >
          {children}
        </main>
        <BottomNav />
      </body>
    </html>
  )
}
