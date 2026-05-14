import * as Sentry from '@sentry/nextjs'
import { scrubEvent, scrubBreadcrumb } from '@/lib/sentry/scrub'
import { IGNORED_ERRORS, DENIED_URLS, noiseFilterBeforeSend } from '@/lib/sentry/noise-filter'

// Client-safe env reading : process.env contient uniquement les vars
// NEXT_PUBLIC_* injectées par Next.js au build. On évite getEnv()
// qui valide des secrets server-only et crasherait dans le browser.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN
const environment = process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? 'development'
const release = process.env.NEXT_PUBLIC_SENTRY_RELEASE

// Pas d'init en test (dummy DSN en CI) ni si aucun DSN
if (dsn && environment !== 'test') {
  Sentry.init({
    dsn,
    environment,
    release,
    tracesSampleRate: environment === 'production' ? 0.1 : 1.0,
    replaysSessionSampleRate: environment === 'production' ? 0.01 : 0,
    replaysOnErrorSampleRate: 1.0,
    integrations: [
      Sentry.replayIntegration({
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
      Sentry.browserTracingIntegration(),
    ],
    ignoreErrors: IGNORED_ERRORS,
    denyUrls: DENIED_URLS,
    beforeSend(event, hint) {
      const scrubbed = scrubEvent(event, hint)
      if (!scrubbed) return null
      return noiseFilterBeforeSend(scrubbed) as typeof event
    },
    beforeBreadcrumb: scrubBreadcrumb,
  })
}
