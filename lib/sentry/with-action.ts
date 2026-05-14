import * as Sentry from '@sentry/nextjs'
import { isSentryEnabled } from './is-enabled'

/**
 * Wrapper pour les Server Actions critiques.
 * Capture l'exception dans Sentry avant de la re-throw.
 * Tags systématiques : `action`, `paroisseSlug` (si fourni).
 */
export async function withAction<T>(
  actionName: string,
  fn: () => Promise<T>,
  options?: { paroisseSlug?: string; extraTags?: Record<string, string> },
): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    if (isSentryEnabled()) {
      const errorToCapture = err instanceof Error ? err : new Error(String(err))
      Sentry.captureException(errorToCapture, {
        tags: {
          action: actionName,
          ...(options?.paroisseSlug ? { paroisseSlug: options.paroisseSlug } : {}),
          ...options?.extraTags,
        },
      })
    }
    throw err
  }
}
