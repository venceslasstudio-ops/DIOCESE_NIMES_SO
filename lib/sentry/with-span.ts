import * as Sentry from '@sentry/nextjs'
import { isSentryEnabled } from './is-enabled'

/**
 * Wrapper helper pour instrumenter les spans critiques.
 * Si Sentry est désactivé, la fonction est exécutée directement
 * sans surcharge mesurable (< 0.5 ms).
 */
export async function withSpan<T>(
  name: string,
  op: string,
  attributes: Record<string, string | number | boolean> = {},
  fn: () => Promise<T>,
): Promise<T> {
  if (!isSentryEnabled()) {
    return fn()
  }
  return Sentry.startSpan({ name, op, attributes }, fn)
}
