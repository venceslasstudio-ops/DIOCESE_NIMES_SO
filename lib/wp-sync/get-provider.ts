import type { WpSyncProvider } from './provider'
import { createWordPressRestProvider } from './providers/wordpress-rest'
import { createNoopProvider } from './providers/noop'
import { getEnv } from '../env'
import { logger } from '../logger'

let _warnedMissingUrl = false

export function getWpSyncProvider(wpSyncEnabled: boolean, authMode: string): WpSyncProvider {
  if (!wpSyncEnabled) {
    return createNoopProvider()
  }

  const env = getEnv()
  if (!env.WP_BASE_URL) {
    if (!_warnedMissingUrl) {
      _warnedMissingUrl = true
      logger.warn('WP_BASE_URL not configured — using noop provider')
    }
    return createNoopProvider()
  }

  return createWordPressRestProvider(authMode)
}
