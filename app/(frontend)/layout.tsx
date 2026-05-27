import type { Metadata, Viewport } from 'next'
import { Playfair_Display } from 'next/font/google'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { cookies, headers } from 'next/headers'
import Script from 'next/script'
import type { ReactNode } from 'react'

import { AppearanceProvider } from '../../components/appearance/appearance-provider'
import { GlobalErrorListener } from '../../components/global-error-listener'
import { WebVitalsReporter } from '../../components/observability/web-vitals-reporter'
import { NavbarErrorBoundary } from '../../components/navbar/navbar-error-boundary'
import { AuraBottomNav } from '../../components/navbar/aura-bottom-nav'
import { SkipLinks } from '../../components/a11y/SkipLinks'
import { RouteAnnouncer } from '../../components/a11y/RouteAnnouncer'
import { ParishSelector } from '../../components/parish-selector/parish-selector'
import { OfflineBanner } from '../../components/pwa/offline-banner'
import { PwaInstallPrompt } from '../../components/pwa/install-prompt'
import { ReconnectToast } from '../../components/pwa/reconnect-toast'
import { ServiceWorkerRegister } from '../../components/pwa/sw-register'
import { UpdateBanner } from '../../components/pwa/update-banner'
import { Toaster } from '../../components/ui/sonner'
import { APPEARANCE_DEFAULTS } from '../../lib/appearance/schema'
import type { AppearancePrefs } from '../../lib/appearance/schema'
import { getCurrentSeason } from '../../lib/liturgique/get-current-season'
import { getEnv } from '../../lib/env'
import { ParishProvider, PARISH_COOKIE_KEY } from '../../lib/parish-context'
import { getBranding } from '../../lib/payload/getBranding'
import { getAllParoisses } from '../../lib/payload/getParoisses'
import { getSetting } from '../../lib/payload/getSettings'
import { appleSplashScreens } from '../../lib/pwa/apple-splash-screens'
import { verifyCookieValue } from '../../lib/security/sign-cookie'
import '../globals.css'

// Force dynamic rendering : le layout fait Promise.all sur des queries Payload
// (getBranding, getAllParoisses, getSetting). Sans ce flag, `next build` essaie
// de pré-rendre statiquement chaque page enfant pendant "Collecting page data"
// et peut hang indéfiniment si une connexion Postgres reste idle. Voir CLAUDE.md.
export const dynamic = 'force-dynamic'

const playfair = Playfair_Display({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
})

// Geist + Geist Mono via the official `geist` package — provides CSS variables
// `--font-geist-sans` / `--font-geist-mono`. We re-expose them as `--font-sans`
// / `--font-mono` via a className composition below so the rest of the app
// keeps using the established variable names.

const HEX_RE = /^#[0-9a-fA-F]{6}$/

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getBranding().catch(() => null)
  const appName = branding?.appName ?? 'Paroisse Nîmes Sud-Ouest'
  const description =
    branding?.metaDescription ?? 'Paroisse Nîmes Sud-Ouest — communauté des 5 paroisses catholiques'
  const ogImage = branding?.ogDefaultImageUrl ?? undefined

  // Anti-indexation tant qu'on n'est pas en NEXT_PUBLIC_ENVIRONMENT=production.
  // Doublure du robots.txt route handler — couvre le cas des crawlers qui ignorent
  // robots.txt (LinkedIn, anciens bots) en exposant la meta directement dans le HTML.
  // Setter NEXT_PUBLIC_ENVIRONMENT=production sur Cloudflare Pages au launch officiel.
  const isProduction = process.env.NEXT_PUBLIC_ENVIRONMENT === 'production'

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
    robots: isProduction
      ? { index: true, follow: true }
      : { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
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

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const env = getEnv()
  const plausibleDomain = env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN
  const plausibleHost = env.NEXT_PUBLIC_PLAUSIBLE_API_HOST
  const supabaseHost = env.NEXT_PUBLIC_SUPABASE_URL
    ? new URL(env.NEXT_PUBLIC_SUPABASE_URL).host
    : 'pwkguejpxaiilzdajlkk.supabase.co'

  const headersList = await headers()
  const pageRequestId = headersList.get('x-request-id') ?? crypto.randomUUID()
  const nonce = headersList.get('x-middleware-request-x-nonce') ?? undefined

  const [branding, paroisses, settings] = await Promise.all([
    getBranding().catch(() => null),
    getAllParoisses().catch(() => [] as Awaited<ReturnType<typeof getAllParoisses>>),
    getSetting().catch(() => null),
  ])
  const liturgicalSeason = getCurrentSeason()

  // ─── Appearance prefs SSR (cookie uniquement, sans DB) ───────────────
  // La page /parametres/apparence a son propre AppearanceProvider avec les prefs DB.
  // Le layout lit seulement le cookie aura_theme pour initialiser le thème anti-flash.
  const cookieStore = await cookies()
  const rawThemeCookie = cookieStore.get('aura_theme')?.value ?? null
  const cookieParish = cookieStore.get(PARISH_COOKIE_KEY)?.value ?? null

  let appearancePrefs = { ...APPEARANCE_DEFAULTS }
  if (rawThemeCookie) {
    const verified = verifyCookieValue(rawThemeCookie)
    if (verified && ['light', 'dark', 'auto'].includes(verified)) {
      appearancePrefs = {
        ...APPEARANCE_DEFAULTS,
        theme: verified as AppearancePrefs['theme'],
      }
    }
  }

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

  // Dataset HTML initiaux pour SSR anti-flash
  const htmlDataset: Record<string, string> = {
    theme: appearancePrefs.theme,
    'text-size': String(appearancePrefs.textSize),
    density: appearancePrefs.density,
    'reduced-motion': appearancePrefs.reducedMotion,
  }

  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${playfair.variable} ${GeistSans.variable} ${GeistMono.variable}`}
      data-theme={htmlDataset.theme}
      data-text-size={htmlDataset['text-size']}
      data-density={htmlDataset.density}
      data-reduced-motion={htmlDataset['reduced-motion']}
      {...(liturgicalSeason ? { 'data-liturgical-season': liturgicalSeason } : {})}
    >
      <head>
        {/* Preconnect — réduit le TTFB des ressources critiques externes */}
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://fonts.gstatic.com" />
        <link rel="preconnect" href={`https://${supabaseHost}`} crossOrigin="anonymous" />
        <link rel="dns-prefetch" href={`https://${supabaseHost}`} />
        {plausibleHost ? (
          <>
            <link rel="dns-prefetch" href={plausibleHost} />
          </>
        ) : null}
        <meta name="x-request-id" content={pageRequestId} />
        {/* Anti-flash script — exécuté de façon synchrone avant hydratation.
            Lit le cookie aura_theme (non-HttpOnly) et applique la classe dark.
            Pour 'auto': détecte le mediaQuery système.
            Maintenu < 200 chars (script inline ne requiert pas de nonce si hash SHA-256 dans CSP). */}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(function(){var c=document.cookie.match(/aura_theme=([^;.]+)/),v=c?c[1]:'auto';if(v==='auto')v=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';var h=document.documentElement;h.dataset.theme=v;h.classList.toggle('dark',v==='dark')})()`,
          }}
        />
        {overrideCss ? <style dangerouslySetInnerHTML={{ __html: overrideCss }} /> : null}
        <script
          nonce={nonce}
          suppressHydrationWarning
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              url: 'https://nimes-sud.catholique.fr',
              potentialAction: {
                '@type': 'SearchAction',
                target: {
                  '@type': 'EntryPoint',
                  urlTemplate: 'https://nimes-sud.catholique.fr/recherche?q={search_term_string}',
                },
                'query-input': 'required name=search_term_string',
              },
            }),
          }}
        />
      </head>
      <body className="antialiased">
        <SkipLinks />
        <OfflineBanner />
        <UpdateBanner />
        <AppearanceProvider initialPrefs={appearancePrefs}>
          <ParishProvider
            paroisses={paroisses}
            defaultParish={defaultParishSlug}
            cookieParish={cookieParish}
          >
            <ParishSelector />
            <main
              id="main-content"
              tabIndex={-1}
              className="relative min-h-screen pb-[calc(96px+env(safe-area-inset-bottom))] focus:outline-none md:pb-[calc(108px+env(safe-area-inset-bottom))]"
              style={{ viewTransitionName: 'page-content' }}
            >
              {children}
            </main>
          </ParishProvider>
        </AppearanceProvider>
        <NavbarErrorBoundary>
          <AuraBottomNav />
        </NavbarErrorBoundary>
        <ServiceWorkerRegister />
        <PwaInstallPrompt />
        <ReconnectToast />
        <GlobalErrorListener />
        <WebVitalsReporter />
        <Toaster />
        <RouteAnnouncer />
        {plausibleDomain ? (
          <Script
            nonce={nonce}
            defer
            data-domain={plausibleDomain}
            src={`${plausibleHost}/js/script.js`}
            strategy="lazyOnload"
          />
        ) : null}
      </body>
    </html>
  )
}
