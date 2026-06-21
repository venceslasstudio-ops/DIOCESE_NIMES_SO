import type { Metadata, Viewport } from 'next'
import { ClerkProvider } from '@clerk/nextjs'
import { frFR } from '@clerk/localizations'
import { Instrument_Serif } from 'next/font/google'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import Script from 'next/script'
import type { ReactNode } from 'react'

import { AppearanceProvider } from '../../components/appearance/appearance-provider'
import { GlobalErrorListener } from '../../components/global-error-listener'
import { WebVitalsReporter } from '../../components/observability/web-vitals-reporter'
import { NavbarErrorBoundary } from '../../components/navbar/navbar-error-boundary'
import { TopBar } from '../../components/chrome/top-bar'
import { TabBar } from '../../components/chrome/tab-bar'
import { SkipLinks } from '../../components/a11y/SkipLinks'
import { RouteAnnouncer } from '../../components/a11y/RouteAnnouncer'
import { OfflineBanner } from '../../components/pwa/offline-banner'
import { ReconnectToast } from '../../components/pwa/reconnect-toast'
import { ServiceWorkerRegister } from '../../components/pwa/sw-register'
import { UpdateBanner } from '../../components/pwa/update-banner'
import { Toaster } from '../../components/ui/sonner'
import { APPEARANCE_DEFAULTS } from '../../lib/appearance/schema'
import type { AppearancePrefs } from '../../lib/appearance/schema'
import { getCurrentSeason } from '../../lib/liturgique/get-current-season'
import { getEnv } from '../../lib/env'
import { ParishProvider } from '../../lib/parish-context'
import { PARISH_COOKIE_KEY } from '../../lib/parish-cookie'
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

// Ollio v2 (DESIGN.md B3) : pile système pour tout le texte (0 Ko, rendu
// natif iOS/Android) + Instrument Serif italique en accent display
// (1 à 3 mots clés dans les grands titres — signature de la référence).
const instrumentSerif = Instrument_Serif({
  variable: '--font-accent',
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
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
  themeColor: '#FFFFFF',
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

  // Gate onboarding : un utilisateur connecté sans paroisse ou sans CGU
  // acceptées est redirigé vers /onboarding (auparavant fait dans le
  // middleware via le JWT Supabase ; déplacé ici car Clerk + Edge ne peut pas
  // charger Payload — données exactes via getCurrentUser).
  const layoutPathname = headersList.get('x-middleware-request-x-pathname') ?? ''
  const onboardingExempt = ['/onboarding', '/connexion', '/inscription', '/legal', '/cgu'].some(
    (p) =>
      layoutPathname === p || layoutPathname.startsWith(p + '/') || layoutPathname.startsWith(p),
  )
  if (!onboardingExempt) {
    const currentUser = await getCurrentUser()
    if (currentUser && (!currentUser.paroisse || !currentUser.acceptedCguVersion)) {
      redirect(
        layoutPathname && layoutPathname !== '/'
          ? `/onboarding?next=${encodeURIComponent(layoutPathname)}`
          : '/onboarding',
      )
    }
  }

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

  // Dark mode EN PAUSE (DESIGN.md A7) : le cookie est lu et conservé pour
  // réactivation future, mais le thème servi est toujours 'light'.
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
  const servedTheme: AppearancePrefs['theme'] = 'light'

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
    theme: servedTheme,
    'text-size': String(appearancePrefs.textSize),
    density: appearancePrefs.density,
    'reduced-motion': appearancePrefs.reducedMotion,
  }

  return (
    <ClerkProvider localization={frFR} signInUrl="/connexion" signUpUrl="/connexion">
      <html
        lang="fr"
        suppressHydrationWarning
        className={instrumentSerif.variable}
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
          {/* Anti-flash script — dark mode EN PAUSE (DESIGN.md A7) : on force le
            thème light quel que soit le cookie ou la préférence système. Le
            script reste en place pour garder le hash CSP stable et réactiver
            facilement plus tard. */}
          <script
            nonce={nonce}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{
              __html: `(function(){var h=document.documentElement;h.dataset.theme='light';h.classList.remove('dark')})()`,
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
              <NavbarErrorBoundary>
                <TopBar />
              </NavbarErrorBoundary>
              <main
                id="main-content"
                tabIndex={-1}
                className="relative min-h-screen pb-[calc(96px+env(safe-area-inset-bottom))] focus:outline-none md:pb-12"
                style={{ viewTransitionName: 'page-content' }}
              >
                {children}
              </main>
            </ParishProvider>
          </AppearanceProvider>
          <NavbarErrorBoundary>
            <TabBar />
          </NavbarErrorBoundary>
          <ServiceWorkerRegister />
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
    </ClerkProvider>
  )
}
