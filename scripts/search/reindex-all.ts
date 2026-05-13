/**
 * Script de réindexation complète vers Meilisearch.
 * Usage :
 *   pnpm search:reindex [--collection annonces|homelies|evenements|groupes|all] [--dry-run] [--batch-size 100] [--yes]
 */

import { getPayload } from 'payload'
import config from '@payload-config'
import { logger } from '@/lib/logger'
import { getSearchProvider, resetSearchProviderCache } from '@/lib/search/providers/get-provider'
import type { SearchDocument } from '@/lib/search/provider'
import { annonceToSearchDoc } from '@/lib/search/mappers/annonce-to-search-doc'
import { homelieToSearchDoc } from '@/lib/search/mappers/homelie-to-search-doc'
import { evenementToSearchDoc } from '@/lib/search/mappers/evenement-to-search-doc'
import { groupeToSearchDoc } from '@/lib/search/mappers/groupe-to-search-doc'

type CollectionName = 'annonces' | 'homelies' | 'evenements' | 'groupes'

const COLLECTIONS: CollectionName[] = ['annonces', 'homelies', 'evenements', 'groupes']

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const MAPPERS: Record<CollectionName, (doc: any) => SearchDocument | null> = {
  annonces: annonceToSearchDoc,
  homelies: homelieToSearchDoc,
  evenements: evenementToSearchDoc,
  groupes: groupeToSearchDoc,
}

interface Args {
  collection: string
  dryRun: boolean
  batchSize: number
  yes: boolean
}

function parseArgs(): Args {
  const args = process.argv.slice(2)
  let collection = 'all'
  let dryRun = false
  let batchSize = 100
  let yes = false

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--collection':
        collection = args[++i] ?? 'all'
        break
      case '--dry-run':
        dryRun = true
        break
      case '--batch-size':
        batchSize = Number(args[++i]) || 100
        break
      case '--yes':
        yes = true
        break
    }
  }

  return { collection, dryRun, batchSize, yes }
}

async function main(): Promise<number> {
  const args = parseArgs()

  const collections = args.collection === 'all' ? COLLECTIONS : [args.collection as CollectionName]
  const invalid = collections.filter((c) => !COLLECTIONS.includes(c))
  if (invalid.length > 0) {
    console.error(`Collections invalides : ${invalid.join(', ')}`)
    console.error(`Valeurs acceptées : ${COLLECTIONS.join(', ')}, all`)
    return 1
  }

  if (!args.yes) {
    console.log(`
⚠️  Réindexation ${args.dryRun ? '(DRY-RUN)' : 'COMPLÈTE'}
   Collections : ${collections.join(', ')}
   Batch size  : ${String(args.batchSize)}
   `)
    console.log('Appuyez sur Entrée pour continuer ou Ctrl+C pour annuler...')
    await new Promise<void>((resolve) => {
      process.stdin.once('data', () => {
        resolve()
      })
    })
  }

  const payload = await getPayload({ config })

  // Reset provider cache pour être sûr d'avoir la dernière config
  resetSearchProviderCache()
  const provider = getSearchProvider()

  logger.info(
    { provider: provider.name, collections, dryRun: args.dryRun, batchSize: args.batchSize },
    'search.reindex.started',
  )

  let totalIndexed = 0
  let totalErrors = 0

  for (const collection of collections) {
    const mapper = MAPPERS[collection]
    let page = 1
    let hasMore = true
    let collectionIndexed = 0
    let collectionTotal = 0

    console.log(`\n[${collection}] Démarrage...`)

    while (hasMore) {
      const result = await payload.find({
        collection,
        depth: 1,
        limit: args.batchSize,
        page,
        overrideAccess: true,
      })

      const docs = result.docs as never[]
      hasMore = docs.length === args.batchSize && result.hasNextPage
      collectionTotal += docs.length

      const batchDocs: SearchDocument[] = []
      for (const doc of docs) {
        const searchDoc = mapper(doc)
        if (searchDoc) {
          batchDocs.push(searchDoc)
        }
      }

      if (!args.dryRun && batchDocs.length > 0) {
        try {
          const r = await provider.indexDocuments(batchDocs)
          collectionIndexed += r.count
          totalIndexed += r.count
        } catch (err) {
          logger.error({ err, collection, page }, 'search.reindex.batch_error')
          totalErrors += batchDocs.length
        }
      } else {
        collectionIndexed += batchDocs.length
        totalIndexed += batchDocs.length
      }

      console.log(
        `[${collection}] ${String(collectionIndexed)}/${String(collectionTotal)} (${String(Math.round((collectionIndexed / Math.max(collectionTotal, 1)) * 100))}%)`,
      )
      page++
    }

    console.log(`[${collection}] Terminé — ${String(collectionIndexed)} docs indexés`)
  }

  logger.info({ totalIndexed, totalErrors }, 'search.reindex.completed')

  console.log(`\n✅ Réindexation terminée`)
  console.log(`   Total indexés : ${String(totalIndexed)}`)
  if (totalErrors > 0) console.log(`   Erreurs       : ${String(totalErrors)}`)

  // Write audit log
  try {
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: 'script:reindex',
        action: 'search.reindex',
        targetType: 'search',
        targetId: args.collection,
        payloadDiff: {
          dryRun: args.dryRun,
          collections,
          totalIndexed,
          totalErrors,
          provider: provider.name,
        },
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.error({ err }, 'search.reindex.audit_log_failed')
  }

  process.exit(0)
}

main().catch((err: unknown) => {
  logger.error({ err }, 'search.reindex.fatal')
  process.exit(1)
})
