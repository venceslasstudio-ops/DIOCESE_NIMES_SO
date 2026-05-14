import { getEnv } from '@/lib/env'

/**
 * Guard runtime : vérifie si Sentry est activé.
 * Côté serveur : lit SENTRY_ENABLED depuis le schéma Zod.
 * Côté client : getEnv() crasherait (secrets server-only manquants),
 * on tombe en fallback sur NEXT_PUBLIC_SENTRY_DSN.
 */
export function isSentryEnabled(): boolean {
  try {
    return getEnv().SENTRY_ENABLED
  } catch {
    // Browser fallback : si un NEXT_PUBLIC_SENTRY_DSN est présent,
    // le client config l'a initialisé.
    if (typeof window !== 'undefined') {
      return Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN)
    }
    return false
  }
}
