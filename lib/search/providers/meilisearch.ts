import { MeiliSearch } from 'meilisearch'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

import type {
  SearchDocument,
  SearchHit,
  SearchProvider,
  SearchQuery,
  SearchResults,
} from '../provider'
import { MEILISEARCH_INDEX_SETTINGS } from './meilisearch-settings'

export class MeilisearchProvider implements SearchProvider {
  readonly name = 'meilisearch' as const
  private client: MeiliSearch
  private lastHealth?: { ok: boolean; latencyMs: number; version?: string }

  constructor(host?: string, apiKey?: string) {
    const env = getEnv()
    const h = host ?? env.MEILI_HOST
    const k = apiKey ?? env.MEILI_ADMIN_KEY ?? env.MEILI_SEARCH_KEY
    if (!h) {
      throw new Error('MEILI_HOST manquant pour MeilisearchProvider')
    }
    this.client = new MeiliSearch({ host: h, apiKey: k })
  }

  async initializeIndexes(): Promise<void> {
    const entries = Object.entries(MEILISEARCH_INDEX_SETTINGS) as [
      string,
      { options?: { primaryKey?: string }; settings: Record<string, unknown> },
    ][]

    for (const [indexName, config] of entries) {
      try {
        await this.client.createIndex(indexName, {
          primaryKey: 'id',
          ...config.options,
        })
        logger.info({ index: indexName }, 'search.meilisearch.index_created')
      } catch (err: unknown) {
        const e = err as { code?: string; message?: string }
        if (e.code === 'index_already_exists') {
          logger.debug({ index: indexName }, 'search.meilisearch.index_exists')
        } else {
          logger.warn({ err, index: indexName }, 'search.meilisearch.index_create_warn')
        }
      }

      const index = this.client.index(indexName)
      await index.updateSettings(config.settings)
      logger.info({ index: indexName }, 'search.meilisearch.settings_updated')
    }
  }

  async indexDocuments(docs: SearchDocument[]): Promise<{ taskId?: string; count: number }> {
    if (docs.length === 0) return { count: 0 }

    const byIndex = groupByIndex(docs)
    let lastTaskId: string | undefined

    for (const [indexName, documents] of Object.entries(byIndex)) {
      const task = await this.client.index(indexName).addDocuments(documents)
      lastTaskId = String(task.taskUid)
      logger.info(
        { index: indexName, count: documents.length, taskId: lastTaskId },
        'search.meilisearch.indexed',
      )
    }

    return { taskId: lastTaskId, count: docs.length }
  }

  async deleteDocuments(indexName: string, ids: string[]): Promise<{ count: number }> {
    await this.client.index(indexName).deleteDocuments(ids)
    logger.info({ index: indexName, count: ids.length }, 'search.meilisearch.deleted')
    return { count: ids.length }
  }

  async deleteByQuery(indexName: string, filter: string): Promise<void> {
    // Meilisearch v1.10 supporte deleteByFilter via POST /indexes/{uid}/documents/delete
    // avec un body { filter: "..." }. Le SDK officiel expose cette méthode.
    try {
      await this.client.index(indexName).deleteDocuments({ filter })
      logger.info({ index: indexName, filter }, 'search.meilisearch.delete_by_filter')
    } catch (err: unknown) {
      // Fallback : si deleteByFilter échoue (SDK trop ancien), on deleteAll en dernier recours
      logger.warn({ err, index: indexName, filter }, 'search.meilisearch.delete_filter_failed')
      await this.client.index(indexName).deleteAllDocuments()
      logger.warn({ index: indexName }, 'search.meilisearch.delete_all_fallback')
    }
  }

  async search(query: SearchQuery): Promise<SearchResults> {
    const start = Date.now()
    const indexes =
      query.indexes && query.indexes.length > 0
        ? query.indexes
        : Object.keys(MEILISEARCH_INDEX_SETTINGS)
    const limit = Math.min(query.limit ?? 20, 50)
    const offset = query.offset ?? 0

    const filterParts: string[] = []
    if (query.filters?.paroisseSlug)
      filterParts.push(`paroisseSlug = "${escapeFilter(query.filters.paroisseSlug)}"`)
    if (query.filters?.categorie)
      filterParts.push(`categorie = "${escapeFilter(query.filters.categorie)}"`)
    if (query.filters?.tags && query.filters.tags.length > 0) {
      const tagFilter = query.filters.tags.map((t) => `tags = "${escapeFilter(t)}"`).join(' OR ')
      filterParts.push(`(${tagFilter})`)
    }
    if (query.filters?.publishedAfter) {
      filterParts.push(`publishedAt >= ${String(query.filters.publishedAfter)}`)
    }

    const multi = await this.client.multiSearch({
      queries: indexes.map((indexName) => ({
        indexUid: indexName,
        q: query.q,
        limit,
        offset,
        filter: filterParts.length > 0 ? filterParts.join(' AND ') : undefined,
        attributesToHighlight: query.highlight !== false ? ['title', 'body'] : undefined,
        highlightPreTag: '<em>',
        highlightPostTag: '</em>',
      })),
    })

    const hits: SearchHit[] = []
    let totalHits = 0

    for (const result of multi.results) {
      totalHits += result.estimatedTotalHits ?? result.totalHits ?? 0
      for (const h of result.hits) {
        const doc = h as Record<string, unknown>
        const formatted = doc._formatted as Record<string, string> | undefined
        hits.push({
          id: String(doc.id),
          indexName: result.indexUid,
          title: formatted?.title ?? (typeof doc.title === 'string' ? doc.title : ''),
          snippet: truncate(formatted?.body ?? (typeof doc.body === 'string' ? doc.body : ''), 200),
          url: typeof doc.url === 'string' ? doc.url : '',
          score: typeof doc._rankingScore === 'number' ? doc._rankingScore : undefined,
          paroisseSlug: typeof doc.paroisseSlug === 'string' ? doc.paroisseSlug : undefined,
          categorie: typeof doc.categorie === 'string' ? doc.categorie : undefined,
          publishedAt: typeof doc.publishedAt === 'number' ? doc.publishedAt : 0,
        })
      }
    }

    // Tri global par score puis publishedAt desc
    hits.sort((a, b) => {
      const scoreDiff = (b.score ?? 0) - (a.score ?? 0)
      if (scoreDiff !== 0) return scoreDiff
      return b.publishedAt - a.publishedAt
    })

    const processingTimeMs = Date.now() - start
    return { hits: hits.slice(0, limit), totalHits, processingTimeMs, query: query.q }
  }

  async healthCheck(): Promise<{ ok: boolean; latencyMs: number; version?: string }> {
    const start = Date.now()
    try {
      const health = await this.client.health()
      const version = (await this.client.getVersion()).pkgVersion
      const latencyMs = Date.now() - start
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      this.lastHealth = { ok: health.status === 'available', latencyMs, version }
      return this.lastHealth
    } catch (err: unknown) {
      const latencyMs = Date.now() - start
      this.lastHealth = { ok: false, latencyMs }
      logger.warn({ err }, 'search.meilisearch.health_failed')
      return this.lastHealth
    }
  }
}

function groupByIndex(docs: SearchDocument[]): Record<string, SearchDocument[]> {
  const map: Record<string, SearchDocument[]> = {}
  for (const doc of docs) {
    ;(map[doc.indexName] ??= []).push(doc)
  }
  return map
}

function escapeFilter(value: string): string {
  return value.replace(/"/g, '\\"')
}

function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text
  return text.slice(0, maxLen) + '…'
}
