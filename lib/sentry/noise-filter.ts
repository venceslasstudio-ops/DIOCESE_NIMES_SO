import type * as Sentry from '@sentry/nextjs'

/**
 * Erreurs systématiques à ignorer côté client.
 */
export const IGNORED_ERRORS: (string | RegExp)[] = [
  'NEXT_REDIRECT',
  'NEXT_NOT_FOUND',
  'ResizeObserver loop limit exceeded',
  'ResizeObserver loop completed with undelivered notifications',
  'Non-Error promise rejection captured',
  /AbortError/,
  /Load failed/,
]

/**
 * URLs à rejeter côté client (extensions navigateur).
 */
export const DENIED_URLS: RegExp[] = [
  /chrome-extension:\/\//,
  /moz-extension:\/\//,
  /safari-extension:\/\//,
  /^webkit-masked-url:\/\//,
  /^safari-web-extension:\/\//,
]

/**
 * beforeSend additionnel pour filtrage de bruit.
 * Complète le scrubEvent (qui gère déjà offline, extensions, NEXT_REDIRECT).
 * Ce helper est appelé APRÈS scrubEvent dans la config client.
 */
export function noiseFilterBeforeSend(event: Sentry.Event): Sentry.Event | null {
  /* eslint-disable-next-line @typescript-eslint/no-unnecessary-condition */
  if (!event) return null

  // Double sécurité extensions
  const firstException = event.exception?.values?.[0]
  const stackFrames = firstException?.stacktrace?.frames ?? []
  if (stackFrames.some((f) => f.filename?.match(/(chrome|moz|safari|safari-web)-extension:\/\//))) {
    return null
  }

  return event
}
