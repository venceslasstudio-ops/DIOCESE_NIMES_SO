import { NextResponse } from 'next/server'
import { getPayload, type Where } from 'payload'
import config from '@payload-config'
import { logger } from '@/lib/logger'
import { getSearchProvider } from '@/lib/search/providers/get-provider'

export const dynamic = 'force-dynamic'

const SEARCHABLE_INDEXES = ['annonces', 'homelies', 'evenements', 'groupes'] as const

/**
 * Cron de cohérence search ↔ DB.
 * Trigger : tous les jours à 03h30.
 * Détecte les drifts entre Meilisearch et Payload, log warning + AuditLog si diff > 5%.
 */
export async function GET(request: Request): Promise<NextResponse> {
  // Auth interne
  const authHeader = request.headers.get('authorization') ?? ''
  const expected = process.env.CRON_INTERNAL_TOKEN
  if (!expected || !authHeader.endsWith(expected)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payload = await getPayload({ config })
  const provider = getSearchProvider()

  const results: {
    index: string
    dbCount: number
    searchCount: number
    diff: number
    drift: boolean
  }[] = []

  let anyDrift = false

  for (const indexName of SEARCHABLE_INDEXES) {
    try {
      const collection = indexName

      // Compter docs DB publiés (approximation via statut)
      const where: Where | undefined =
        indexName === 'homelies'
          ? undefined // homelies n'ont pas de statut
          : { statut: { equals: 'published' } }

      const dbResult = await payload.find({
        collection,
        where,
        limit: 0,
        overrideAccess: true,
      })
      const dbCount = dbResult.totalDocs

      // Compter docs Meilisearch
      let searchCount = 0
      try {
        const searchResult = await provider.search({ q: '', indexes: [indexName], limit: 0 })
        searchCount = searchResult.totalHits
      } catch {
        // Si l'index n'existe pas encore, count = 0
        searchCount = 0
      }

      const diff = Math.abs(dbCount - searchCount)
      const drift = diff > 20 || (dbCount > 0 && diff / dbCount > 0.05)

      results.push({ index: indexName, dbCount, searchCount, diff, drift })

      if (drift) {
        anyDrift = true
        logger.warn({ index: indexName, dbCount, searchCount, diff }, 'search.coherence.drift')

        // AuditLog
        try {
          await payload.create({
            collection: 'audit-logs',
            data: {
              userId: 'cron:search-coherence',
              action: 'search.coherence.drift',
              targetType: 'search',
              targetId: indexName,
              payloadDiff: {
                dbCount,
                searchCount,
                diff,
                provider: provider.name,
              },
            },
            overrideAccess: true,
          })
        } catch (err) {
          logger.error({ err, index: indexName }, 'search.coherence.audit_log_failed')
        }

        // Auto-reindex optionnel si drift > 20%
        if (
          process.env.SEARCH_AUTO_REINDEX_ON_DRIFT === 'true' &&
          dbCount > 0 &&
          diff / dbCount > 0.2
        ) {
          logger.info({ index: indexName }, 'search.coherence.auto_reindex_triggered')
          // Le script reindex est trop lourd pour un cron HTTP — on logue seulement
          // l'ops doit lancer `pnpm search:reindex --collection <index>` manuellement
        }
      }
    } catch (err) {
      logger.error({ err, index: indexName }, 'search.coherence.check_error')
    }
  }

  return NextResponse.json({
    ok: true,
    drift: anyDrift,
    results,
    provider: provider.name,
  })
}
