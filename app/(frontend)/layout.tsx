import type { Metadata, Viewport } from 'next'
import { Geist, Playfair_Display } from 'next/font/google'
import { headers } from 'next/headers'
import Script from 'next/script'
import type { ReactNode } from 'react'

export const dynamic = 'force-dynamic'

import { GlobalErrorListener } from '../../components/global-error-listener'
import { NavbarShell } from '../../components/navbar/navbar-shell'
import { ParishSelector } from '../../components/parish-selector/parish-selector'
import { OfflineBanner } from '../../components/pwa/offline-banner'
import { ServiceWorkerRegister } from '../../components/pwa/sw-register'
import { UpdateBanner } from '../../components/pwa/update-banner'
import { Toaster } from '../../components/ui/sonner'
import { getEnv } from '../../lib/env'
import { ParishProvider } from '../../lib/parish-context'
import { getBranding } from '../../lib/payload/getBranding'
import { getAllParoisses } from '../../lib/payload/getParoisses'
import { getSetting } from '../../lib/payload/getSettings'
import { appleSplashScreens } from '../../lib/pwa/apple-splash-screens'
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
    branding?.metaDescription ?? 'Paroisse Nîmes Sud-Ouest — communauté des 5 paroisses catholiques'
  const ogImage = branding?.ogDefaultImageUrl ?? undefined

  return {
    title: { default: appName, template: `%s — ${appName}` },
    description,
    manifest: '/manifest.json',
    appleWebApp: {
      title: 'Diocèse NSO',
      capable: true,
      statusBarStyle: 'black-translucent',
      startupImage: appleSplashScreens,
    },
    icons: {
      apple: [{ url: '/icons/apple-icon-180.png', sizes: '180x180' }],
    },
    openGraph: {
      title: appName,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#7A9E7E',
  viewportFit: 'cover',
}

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const env = getEnv()
  const plausibleDomain = env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN
  const plausibleHost = env.NEXT_PUBLIC_PLAUSIBLE_API_HOST

  const headersList = await headers()
  const pageRequestId = headersList.get('x-request-id') ?? crypto.randomUUID()

  const [branding, paroisses, settings] = await Promise.all([
    getBranding().catch(() => null),
    getAllParoisses().catch(() => [] as Awaited<ReturnType<typeof getAllParoisses>>),
    getSetting().catch(() => null),
  ])

  const defaultParishRel = settings?.defaultParish
  const defaultParishSlug =
    defaultParishRel && typeof defaultParishRel === 'object' && 'slug' in defaultParishRel
      ? defaultParishRel.slug || null
      : null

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
        <meta name="x-request-id" content={pageRequestId} />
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
        {overrideCss ? <style dangerouslySetInnerHTML={{ __html: overrideCss }} /> : null}
      </head>
      <body className="antialiased">
        <OfflineBanner />
        <UpdateBanner />
        <ParishProvider paroisses={paroisses} defaultParish={defaultParishSlug}>
          <ParishSelector />
          <main
            id="main-content"
            tabIndex={-1}
            className="min-h-screen pb-[calc(72px+env(safe-area-inset-bottom))] focus:outline-none md:pb-[calc(88px+env(safe-area-inset-bottom))]"
            style={{ viewTransitionName: 'page-content' }}
          >
            {children}
          </main>
        </ParishProvider>
        <NavbarShell />
        <ServiceWorkerRegister />
        <GlobalErrorListener />
        <Toaster />
        {plausibleDomain ? (
          <Script
            defer
            data-domain={plausibleDomain}
            src={`${plausibleHost}/js/script.js`}
            strategy="afterInteractive"
          />
        ) : null}
      </body>
    </html>
  )
}
