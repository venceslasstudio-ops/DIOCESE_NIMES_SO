export type SearchIndexName = 'annonces' | 'homelies' | 'evenements' | 'groupes'

export interface SearchDocument {
  id: string
  indexName: SearchIndexName
  title: string
  body: string
  paroisseSlug?: string
  categorie?: string
  tags?: string[]
  url: string
  publishedAt: number
  extra?: Record<string, unknown>
}

export interface SearchQuery {
  q: string
  indexes?: string[]
  filters?: {
    paroisseSlug?: string
    categorie?: string
    tags?: string[]
    publishedAfter?: number
  }
  limit?: number
  offset?: number
  highlight?: boolean
}

export interface SearchHit {
  id: string
  indexName: string
  title: string
  snippet: string
  url: string
  score?: number
  paroisseSlug?: string
  categorie?: string
  publishedAt: number
}

export interface SearchResults {
  hits: SearchHit[]
  totalHits: number
  processingTimeMs: number
  query: string
}

export interface SearchProvider {
  readonly name: 'meilisearch' | 'postgres' | 'noop'
  indexDocuments(docs: SearchDocument[]): Promise<{ taskId?: string; count: number }>
  deleteDocuments(indexName: string, ids: string[]): Promise<{ count: number }>
  deleteByQuery(indexName: string, filter: string): Promise<void>
  search(query: SearchQuery): Promise<SearchResults>
  healthCheck(): Promise<{ ok: boolean; latencyMs: number; version?: string }>
  initializeIndexes(): Promise<void>
}
