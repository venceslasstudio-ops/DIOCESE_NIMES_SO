import { getEnv } from '@/lib/env'

import type { SearchProvider } from '../provider'
import { MeilisearchProvider } from './meilisearch'
import { NoopProvider } from './noop'
import { PostgresProvider } from './postgres'

let cachedProvider: SearchProvider | null = null

export function getSearchProvider(): SearchProvider {
  if (cachedProvider) return cachedProvider

  const env = getEnv()
  // Résolution du défaut `noop` (valeur non configurée) : meilisearch si
  // configuré, sinon le fallback Postgres `to_tsvector`. Les colonnes
  // `search_tsv` + index GIN + triggers existent en DB (migration
  // 20260512_230000_search_tsvector, appliquée) → aucun reindex requis. La
  // recherche est ainsi active par défaut en prod comme en dev, au lieu d'être
  // muette. Pour la désactiver explicitement, instancier NoopProvider en dur.
  let providerName = env.SEARCH_PROVIDER
  if (providerName === 'noop') {
    providerName = env.MEILI_HOST ? 'meilisearch' : 'postgres'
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
    default:
      // `noop` est résolu plus haut → branche défensive (jamais atteinte).
      cachedProvider = new NoopProvider()
      break
  }

  return cachedProvider
}

export function resetSearchProviderCache(): void {
  cachedProvider = null
}
