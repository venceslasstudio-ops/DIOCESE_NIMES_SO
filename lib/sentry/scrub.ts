import type * as Sentry from '@sentry/nextjs'

const EMAIL_REGEX = /[\w.+-]+@[\w-]+\.[\w.-]+/g
const SENSITIVE_QUERY_PARAMS = ['token', 'code', 'magicLink', 'email', 'apiKey']
const SENSITIVE_HEADERS = [
  'authorization',
  'cookie',
  'set-cookie',
  'x-supabase-auth',
  'x-supabase-anon-key',
  'x-supabase-service-role-key',
  'x-cron-secret',
]

function stripSensitiveQuery(url: string): string {
  try {
    const u = new URL(url)
    for (const param of SENSITIVE_QUERY_PARAMS) {
      u.searchParams.delete(param)
    }
    return u.toString()
  } catch {
    // Si l'URL est malformée, on tente un regex fallback
    let cleaned = url
    for (const param of SENSITIVE_QUERY_PARAMS) {
      const re = new RegExp(`([?&])${param}=[^&]*&?`, 'g')
      cleaned = cleaned.replace(re, '$1')
    }
    // Nettoyer les ? orphelins ou doubles &&
    cleaned = cleaned.replace(/\?&/, '?').replace(/&&+/g, '&').replace(/\?$/g, '')
    return cleaned
  }
}

function scrubEmails(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replace(EMAIL_REGEX, '[email]')
  }
  if (Array.isArray(value)) {
    return value.map(scrubEmails)
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = scrubEmails(v)
    }
    return out
  }
  return value
}

/**
 * Scrubbing d'évent Sentry avant envoi.
 * Supprime cookies, headers sensibles, params URL, emails profonds.
 * Retourne null pour dropper l'event (offline, extensions, etc.).
 */
export function scrubEvent(event: Sentry.Event, _hint?: Sentry.EventHint): Sentry.Event | null {
  /* eslint-disable-next-line @typescript-eslint/no-unnecessary-condition */
  if (!event) return null

  const firstException = event.exception?.values?.[0]

  // Drop offline fetch errors
  if (
    firstException?.value === 'TypeError: Failed to fetch' &&
    typeof navigator !== 'undefined' &&
    !navigator.onLine
  ) {
    return null
  }

  // Drop extension stack frames
  const stackFrames = firstException?.stacktrace?.frames ?? []
  if (stackFrames.some((f) => f.filename?.match(/(chrome|moz|safari|safari-web)-extension:\/\//))) {
    return null
  }

  // Drop NEXT_REDIRECT
  if (firstException?.type === 'NEXT_REDIRECT') {
    return null
  }

  // Request scrubbing
  if (event.request) {
    const req = event.request as Record<string, unknown>
    delete req.cookies
    if (event.request.headers) {
      const headers = event.request.headers as Record<string, unknown>
      const keysToDelete = new Set<string>()
      for (const h of SENSITIVE_HEADERS) {
        keysToDelete.add(h)
        keysToDelete.add(h.toLowerCase())
      }
      for (const key of Object.keys(headers)) {
        if (keysToDelete.has(key)) {
          // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
          delete headers[key]
        }
      }
    }
    if (event.request.url) {
      event.request.url = stripSensitiveQuery(event.request.url)
    }
  }

  // Deep email scrub (préserver user.email légitime)
  const userEmail = event.user?.email
  if (event.message) {
    event.message = scrubEmails(event.message) as string
  }
  if (event.extra) {
    event.extra = scrubEmails(event.extra) as Record<string, unknown>
  }
  if (event.contexts) {
    event.contexts = scrubEmails(event.contexts) as Sentry.Event['contexts']
  }
  // Restaurer l'email utilisateur si présent
  if (userEmail && event.user) {
    ;(event.user as Record<string, unknown>).email = userEmail
  }

  // Supprimer body payloads
  if (event.extra && typeof event.extra === 'object' && 'body' in event.extra) {
    delete (event.extra as Record<string, unknown>).body
  }
  if (event.contexts && 'body' in event.contexts) {
    delete (event.contexts as Record<string, unknown>).body
  }

  return event
}

/**
 * Scrubbing de breadcrumbs avant envoi.
 * Filtre les fetch sur routes sensibles (messagerie, auth).
 */
export function scrubBreadcrumb(breadcrumb: Sentry.Breadcrumb): Sentry.Breadcrumb | null {
  /* eslint-disable-next-line @typescript-eslint/no-unnecessary-condition */
  if (!breadcrumb) return null

  if (breadcrumb.category === 'fetch' && typeof breadcrumb.data?.url === 'string') {
    const url = breadcrumb.data.url
    if (url.includes('/api/messagerie/') || url.includes('/api/auth/')) {
      return null
    }
    breadcrumb.data.url = stripSensitiveQuery(url)
  }

  // Scrubber les emails dans le message du breadcrumb
  if (typeof breadcrumb.message === 'string') {
    breadcrumb.message = breadcrumb.message.replace(EMAIL_REGEX, '[email]')
  }

  return breadcrumb
}
