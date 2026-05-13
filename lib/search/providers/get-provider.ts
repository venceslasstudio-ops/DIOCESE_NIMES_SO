import { getEnv } from '@/lib/env'

import type { SearchProvider } from '../provider'
import { MeilisearchProvider } from './meilisearch'
import { NoopProvider } from './noop'
import { PostgresProvider } from './postgres'

let cachedProvider: SearchProvider | null = null

export function getSearchProvider(): SearchProvider {
  if (cachedProvider) return cachedProvider

  const env = getEnv()
  // Défaut AC-4 : meilisearch en prod si configuré, sinon postgres en dev/test
  let providerName = env.SEARCH_PROVIDER
  if (providerName === 'noop' && env.NODE_ENV === 'production' && env.MEILI_HOST) {
    providerName = 'meilisearch'
  }
  if (providerName === 'noop' && env.NODE_ENV !== 'production') {
    providerName = 'postgres'
  }

  switch (providerName) {
    case 'meilisearch': {
      if (!env.MEILI_HOST) {
        // Dégrader vers postgres si Meilisearch non configuré
        cachedProvider = new PostgresProvider()
        return cachedProvider
      }
      cachedProvider = new MeilisearchProvider()
      break
    }
    case 'postgres':
      cachedProvider = new PostgresProvider()
      break
    case 'noop':
    default:
      cachedProvider = new NoopProvider()
      break
  }

  return cachedProvider
}

export function resetSearchProviderCache(): void {
  cachedProvider = null
}
