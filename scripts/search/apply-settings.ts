/**
 * Script pour réappliquer les settings Meilisearch au boot.
 * Idempotent : peut être exécuté à chaque déploiement.
 */

import { logger } from '@/lib/logger'
import { getSearchProvider, resetSearchProviderCache } from '@/lib/search/providers/get-provider'

async function main(): Promise<void> {
  resetSearchProviderCache()
  const provider = getSearchProvider()

  console.log(`Applying search settings via ${provider.name}...`)
  await provider.initializeIndexes()
  console.log('Settings applied successfully.')

  logger.info({ provider: provider.name }, 'search.settings.applied')
}

main().catch((err: unknown) => {
  logger.error({ err }, 'search.settings.apply_failed')
  console.error('Failed to apply search settings:', err)
  process.exit(1)
})
