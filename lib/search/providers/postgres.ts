import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

import { logger } from '@/lib/logger'

import type {
  SearchDocument,
  SearchHit,
  SearchProvider,
  SearchQuery,
  SearchResults,
} from '../provider'

const INDEX_TO_TABLE: Record<string, string> = {
  annonces: 'annonces',
  homelies: 'homelies',
  evenements: 'evenements',
  groupes: 'groupes',
}

interface TableConfig {
  titleCol: string
  bodyCol: string | null
  categorieCol: string | null
  paroisseCol: string | null
  publishedAtCol: string
  statutPublished: string | null
  statutCol: string | null
  slugCol: string
}

/**
 * Mapping des colonnes DB Payload par table.
 * Le fallback Postgres est volontairement dégradé : il n'indexe que les
 * champs texte disponibles (titre, extrait, description jsonb::text).
 */
const TABLE_CONFIG: Record<string, TableConfig> = {
  annonces: {
    titleCol: 'titre',
    bodyCol: 'extrait',
    categorieCol: 'categorie',
    paroisseCol: 'paroisse_id',
    publishedAtCol: 'created_at',
    statutPublished: 'published',
    statutCol: 'statut',
    slugCol: 'slug',
  },
  homelies: {
    titleCol: 'titre',
    bodyCol: 'transcript',
    categorieCol: null,
    paroisseCol: 'paroisse_id',
    publishedAtCol: 'date',
    statutPublished: null,
    statutCol: null,
    slugCol: 'slug',
  },
  evenements: {
    titleCol: 'titre',
    bodyCol: 'description',
    categorieCol: 'categorie',
    paroisseCol: null,
    publishedAtCol: 'date_debut',
    statutPublished: 'published',
    statutCol: 'statut',
    slugCol: 'slug',
  },
  groupes: {
    titleCol: 'nom',
    bodyCol: 'description',
    categorieCol: 'categorie_groupe',
    paroisseCol: 'paroisse_id',
    publishedAtCol: 'created_at',
    statutPublished: 'published',
    statutCol: 'statut',
    slugCol: 'slug',
  },
}

async function getPool() {
  // Import dynamique pour éviter le chargement de payload.config.ts au
  // module-load (qui force `getEnv()` et casse les tests qui mockent l'env).
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config })
  const adapter = payload.db as unknown as PostgresAdapter
  return adapter.pool
}

export class PostgresProvider implements SearchProvider {
  readonly name = 'postgres' as const

  // eslint-disable-next-line @typescript-eslint/require-await
  async initializeIndexes(): Promise<void> {
    // Pas d'indexation explicite nécessaire : tsvector géré par Postgres (migration)
    logger.info({}, 'search.postgres.initialized')
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async indexDocuments(_docs: SearchDocument[]): Promise<{ taskId?: string; count: number }> {
    // Postgres fallback n'indexe pas explicitement : tsvector est maintenu par trigger
    return { count: 0 }
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async deleteDocuments(_indexName: string, _ids: string[]): Promise<{ count: number }> {
    return { count: 0 }
  }

  async deleteByQuery(_indexName: string, _filter: string): Promise<void> {
    // no-op en fallback
  }

  async search(query: SearchQuery): Promise<SearchResults> {
    const start = Date.now()
    const indexes =
      query.indexes && query.indexes.length > 0 ? query.indexes : Object.keys(INDEX_TO_TABLE)
    const limit = Math.min(query.limit ?? 20, 50)
    const offset = query.offset ?? 0

    const pool = await getPool()
    const allHits: SearchHit[] = []

    for (const indexName of indexes) {
      const table = INDEX_TO_TABLE[indexName]
      if (!table) continue
      const cfg = TABLE_CONFIG[table]
      if (!cfg) continue

      const { sql, params } = buildSearchSql(table, cfg, query, limit, offset)

      try {
        const result = await pool.query(sql, params)
        const rows = result.rows as {
          id: string | number
          title: string
          snippet: string | null
          rank: number
          paroisse_id?: string | number | null
          categorie?: string | null
          published_at?: string | Date | null
          slug?: string | null
        }[]

        for (const row of rows) {
          allHits.push({
            id: String(row.id),
            indexName,
            title: row.title,
            snippet: row.snippet ?? '',
            url: row.slug ? `/${indexName}/${row.slug}` : '',
            score: row.rank,
            paroisseSlug: row.paroisse_id ? String(row.paroisse_id) : undefined,
            categorie: row.categorie ?? undefined,
            publishedAt: row.published_at ? new Date(row.published_at).getTime() : 0,
          })
        }
      } catch (err: unknown) {
        logger.warn({ err, index: indexName }, 'search.postgres.query_failed')
      }
    }

    // Tri global par rank desc
    allHits.sort((a, b) => (b.score ?? 0) - (a.score ?? 0))

    const processingTimeMs = Date.now() - start
    return {
      hits: allHits.slice(0, limit),
      totalHits: allHits.length,
      processingTimeMs,
      query: query.q,
    }
  }

  async healthCheck(): Promise<{ ok: boolean; latencyMs: number; version?: string }> {
    const start = Date.now()
    try {
      const pool = await getPool()
      await pool.query('SELECT 1')
      return { ok: true, latencyMs: Date.now() - start }
    } catch (err: unknown) {
      logger.warn({ err }, 'search.postgres.health_failed')
      return { ok: false, latencyMs: Date.now() - start }
    }
  }
}

function buildSearchSql(
  table: string,
  cfg: TableConfig,
  query: SearchQuery,
  limit: number,
  offset: number,
): { sql: string; params: (string | number)[] } {
  const params: (string | number)[] = [query.q, limit, offset]
  const filters: string[] = []

  // Filtre par catégorie
  if (query.filters?.categorie && cfg.categorieCol) {
    params.push(query.filters.categorie)
    filters.push(`${cfg.categorieCol} = $${String(params.length)}`)
  }

  // Filtre publishedAfter
  if (query.filters?.publishedAfter && cfg.publishedAtCol) {
    params.push(new Date(query.filters.publishedAfter).toISOString())
    filters.push(`${cfg.publishedAtCol} >= $${String(params.length)}`)
  }

  // Filtre statut = published (seulement si la table a un statut et une valeur cible)
  const statutFilter =
    cfg.statutPublished && cfg.statutCol ? ` AND ${cfg.statutCol} = '${cfg.statutPublished}'` : ''

  // Colonne snippet : on préfère bodyCol (extrait/description) sinon titleCol
  const snippetCol = cfg.bodyCol ?? cfg.titleCol

  return {
    sql: `
      SELECT
        id::text,
        ${cfg.titleCol} AS title,
        COALESCE(${snippetCol}::text, '') AS snippet,
        ts_rank(search_tsv, plainto_tsquery('french', $1)) AS rank,
        ${cfg.paroisseCol ?? 'NULL'} AS paroisse_id,
        ${cfg.categorieCol ?? 'NULL'} AS categorie,
        ${cfg.publishedAtCol} AS published_at,
        ${cfg.slugCol} AS slug
      FROM ${table}
      WHERE search_tsv @@ plainto_tsquery('french', $1)${statutFilter}
      ${filters.length > 0 ? ' AND ' + filters.join(' AND ') : ''}
      ORDER BY rank DESC
      LIMIT $2 OFFSET $3
    `.trim(),
    params,
  }
}
