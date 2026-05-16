import * as Sentry from '@sentry/nextjs'
import { scrubEvent, scrubBreadcrumb } from '@/lib/sentry/scrub'
import { IGNORED_ERRORS, DENIED_URLS, noiseFilterBeforeSend } from '@/lib/sentry/noise-filter'

// Client-safe env reading : process.env contient uniquement les vars
// NEXT_PUBLIC_* injectées par Next.js au build. On évite getEnv()
// qui valide des secrets server-only et crasherait dans le browser.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN
const environment = process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? 'development'
const release = process.env.NEXT_PUBLIC_SENTRY_RELEASE
const isProd = environment === 'production'

// Pas d'init en test (dummy DSN en CI) ni si aucun DSN
if (dsn && environment !== 'test') {
  Sentry.init({
    dsn,
    environment,
    release,
    // Traces réduites en prod (vs 0.1) — suffisant pour les p75/p95 web vitals
    // sans surcharger le réseau 3G.
    tracesSampleRate: isProd ? 0.05 : 1.0,
    // Session replay non chargé au boot (économie ~60-100 KB gzip). Le
    // module est lazy-loadé après la première erreur globale, voir bloc
    // ci-dessous. En dev on garde 0 pour ne pas polluer.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    integrations: [Sentry.browserTracingIntegration()],
    ignoreErrors: IGNORED_ERRORS,
    denyUrls: DENIED_URLS,
    beforeSend(event, hint) {
      const scrubbed = scrubEvent(event, hint)
      if (!scrubbed) return null
      return noiseFilterBeforeSend(scrubbed) as typeof event
    },
    beforeBreadcrumb: scrubBreadcrumb,
  })

  // Lazy-load replayIntegration uniquement après la première erreur,
  // en prod uniquement. Le bundle initial reste léger ; le replay est
  // disponible pour les sessions qui en ont vraiment besoin.
  if (isProd && typeof window !== 'undefined') {
    let replayLoaded = false
    const loadReplay = () => {
      if (replayLoaded) return
      replayLoaded = true
      void import('@sentry/nextjs').then((mod) => {
        Sentry.addIntegration(
          mod.replayIntegration({
            maskAllText: true,
            maskAllInputs: true,
            blockAllMedia: true,
            mask: [
              '[data-sensitive]',
              'input[type="email"]',
              'input[type="password"]',
              'textarea[data-private]',
            ],
          }),
        )
      })
    }
    window.addEventListener('error', loadReplay, { once: true })
    window.addEventListener('unhandledrejection', loadReplay, { once: true })
  }
}
