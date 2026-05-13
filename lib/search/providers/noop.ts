import { logger } from '@/lib/logger'

import type { SearchDocument, SearchProvider, SearchQuery, SearchResults } from '../provider'

let warned = false

export class NoopProvider implements SearchProvider {
  readonly name = 'noop' as const

  constructor() {
    if (!warned) {
      logger.warn({}, 'search.noop.active: la recherche est désactivée (SEARCH_PROVIDER=noop)')
      warned = true
    }
  }

  async initializeIndexes(): Promise<void> {
    // no-op
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async indexDocuments(_docs: SearchDocument[]): Promise<{ taskId?: string; count: number }> {
    return { count: 0 }
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async deleteDocuments(_indexName: string, ids: string[]): Promise<{ count: number }> {
    return { count: ids.length }
  }

  async deleteByQuery(_indexName: string, _filter: string): Promise<void> {
    // no-op
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async search(query: SearchQuery): Promise<SearchResults> {
    return { hits: [], totalHits: 0, processingTimeMs: 0, query: query.q }
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async healthCheck(): Promise<{ ok: boolean; latencyMs: number; version?: string }> {
    return { ok: true, latencyMs: 0 }
  }
}
