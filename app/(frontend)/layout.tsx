import type { Metadata, Viewport } from 'next'
import { Geist, Playfair_Display } from 'next/font/google'
import type { ReactNode } from 'react'

import { NavbarShell } from '../../components/navbar/navbar-shell'
import { getBranding } from '../../lib/payload/getBranding'
import '../globals.css'

const playfair = Playfair_Display({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
})

const geist = Geist({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  display: 'swap',
})

const HEX_RE = /^#[0-9a-fA-F]{6}$/

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding().catch(() => null)
  const appName = branding?.appName ?? 'Paroisse Nîmes Sud-Ouest'
  const description =
    branding?.metaDescription ??
    'Paroisse Nîmes Sud-Ouest — communauté des 5 paroisses catholiques'
  const ogImage = branding?.ogDefaultImageUrl ?? undefined

  return {
    title: { default: appName, template: `%s — ${appName}` },
    description,
    manifest: '/manifest.json',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
    },
    openGraph: {
      title: appName,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#181C19',
  viewportFit: 'cover',
}

export default async function FrontendLayout({ children }: { children: ReactNode }) {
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
    <html lang="fr" suppressHydrationWarning className={`${playfair.variable} ${geist.variable}`}>
      <head>
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var stored = null;
                try { stored = localStorage.getItem('theme'); } catch (e) {}
                var prefersDark = false;
                try { prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
                var theme = stored || (prefersDark ? 'dark' : 'light');
                document.documentElement.setAttribute('data-theme', theme);
              } catch (e) {}
            `,
          }}
        />
        {overrideCss ? (
          <style dangerouslySetInnerHTML={{ __html: overrideCss }} />
        ) : null}
      </head>
      <body className="antialiased">
        <main
          id="main-content"
          tabIndex={-1}
          className="min-h-screen pb-[calc(theme(spacing.16)+env(safe-area-inset-bottom))] md:pb-0 md:pl-20 focus:outline-none"
          style={{ viewTransitionName: 'page-content' }}
        >
          {children}
        </main>
        <NavbarShell />
      </body>
    </html>
  )
}
