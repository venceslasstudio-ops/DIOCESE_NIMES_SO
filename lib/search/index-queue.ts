import { logger } from '@/lib/logger'
import { getSearchProvider } from './providers/get-provider'
import type { SearchDocument } from './provider'

const DEBOUNCE_MS = Number(process.env.SEARCH_INDEX_DEBOUNCE_MS ?? 15000)

interface QueueItem {
  collection: string
  docId: string
  action: 'upsert' | 'delete'
}

interface FlushState {
  timer: ReturnType<typeof setTimeout>
  items: QueueItem[]
  flushing: boolean
}

const flushes = new Map<string, FlushState>()

function makeKey(collection: string): string {
  return collection
}

/**
 * Ajoute une opération d'indexation à la queue débouncée.
 * Les opérations sont accumulées pendant 15 s (configurable) puis
 * envoyées en batch à Meilisearch.
 */
export function enqueueIndex(opts: {
  collection: string
  docId: string
  action: 'upsert' | 'delete'
}): void {
  const key = makeKey(opts.collection)
  const existing = flushes.get(key)

  if (existing) {
    // Accumuler : remplacer l'action si le même docId est déjà en queue
    const idx = existing.items.findIndex((i) => i.docId === opts.docId)
    if (idx >= 0) {
      existing.items[idx] = opts
    } else {
      existing.items.push(opts)
    }
    logger.info(
      {
        collection: opts.collection,
        docId: opts.docId,
        action: opts.action,
        queueSize: existing.items.length,
      },
      'search.index.enqueue.coalesced',
    )
    return
  }

  const entry: FlushState = {
    timer: setTimeout(() => {
      void fireFlush(key)
    }, DEBOUNCE_MS),
    items: [opts],
    flushing: false,
  }

  flushes.set(key, entry)
  logger.info(
    {
      collection: opts.collection,
      docId: opts.docId,
      action: opts.action,
      debounceMs: DEBOUNCE_MS,
    },
    'search.index.enqueue.start',
  )
}

async function fireFlush(key: string): Promise<void> {
  const state = flushes.get(key)
  if (!state || state.flushing) return
  state.flushing = true
  flushes.delete(key)

  logger.info({ collection: key, count: state.items.length }, 'search.index.debounce.fire')

  try {
    await flushBatch(key, state.items)
  } catch (err) {
    logger.error({ err, collection: key }, 'search.index.debounce.error')
  }
}

async function flushBatch(collection: string, items: QueueItem[]): Promise<void> {
  if (items.length === 0) return

  const provider = getSearchProvider()

  // Séparer upserts et deletes
  const upserts = items.filter((i) => i.action === 'upsert')
  const deletes = items.filter((i) => i.action === 'delete')

  // Dédoublonner les upserts (dernier gagne)
  const lastUpsertMap = new Map<string, QueueItem>()
  for (const u of upserts) {
    lastUpsertMap.set(u.docId, u)
  }

  // Envoyer les upserts groupés par index
  const upsertDocs: SearchDocument[] = []
  for (const u of lastUpsertMap.values()) {
    const doc = await resolveDocForIndex(collection, u.docId)
    if (doc) {
      upsertDocs.push(doc)
    }
  }

  if (upsertDocs.length > 0) {
    try {
      const result = await provider.indexDocuments(upsertDocs)
      logger.info(
        { collection, count: result.count, taskId: result.taskId },
        'search.index.flush.upserts',
      )
    } catch (err) {
      logger.error(
        { err, collection, count: upsertDocs.length },
        'search.index.flush.upserts_error',
      )
    }
  }

  // Envoyer les deletes groupés par index
  if (deletes.length > 0) {
    const indexName = collectionToIndexName(collection)
    if (indexName) {
      try {
        const ids = [...new Set(deletes.map((d) => d.docId))]
        const result = await provider.deleteDocuments(indexName, ids)
        logger.info({ collection, count: result.count }, 'search.index.flush.deletes')
      } catch (err) {
        logger.error({ err, collection, count: deletes.length }, 'search.index.flush.deletes_error')
      }
    }
  }
}

/**
 * Résout un document Payload vers un SearchDocument pour l'indexation.
 * Cette fonction est appelée au moment du flush (pas au enqueue),
 * pour garantir que le document à jour est indexé.
 */
async function resolveDocForIndex(
  collection: string,
  docId: string,
): Promise<SearchDocument | null> {
  try {
    const { getPayload } = await import('payload')
    const config = (await import('@payload-config')).default
    const payload = await getPayload({ config })

    const doc = await payload.findByID({
      collection: collection as Parameters<typeof payload.findByID>[0]['collection'],
      id: docId,
      depth: 1,
      overrideAccess: true,
    })

    switch (collection) {
      case 'annonces': {
        const { annonceToSearchDoc } = await import('./mappers/annonce-to-search-doc')
        return annonceToSearchDoc(doc as never)
      }
      case 'homelies': {
        const { homelieToSearchDoc } = await import('./mappers/homelie-to-search-doc')
        return homelieToSearchDoc(doc as never)
      }
      case 'evenements': {
        const { evenementToSearchDoc } = await import('./mappers/evenement-to-search-doc')
        return evenementToSearchDoc(doc as never)
      }
      case 'groupes': {
        const { groupeToSearchDoc } = await import('./mappers/groupe-to-search-doc')
        return groupeToSearchDoc(doc as never)
      }
      default:
        return null
    }
  } catch (err) {
    logger.error({ err, collection, docId }, 'search.index.resolve_doc_error')
    return null
  }
}

function collectionToIndexName(collection: string): string | null {
  switch (collection) {
    case 'annonces':
      return 'annonces'
    case 'homelies':
      return 'homelies'
    case 'evenements':
      return 'evenements'
    case 'groupes':
      return 'groupes'
    default:
      return null
  }
}

/**
 * Vide tous les timers en attente (utile principalement en tests).
 */
export function clearAllIndexTimers(): void {
  for (const state of flushes.values()) {
    clearTimeout(state.timer)
  }
  flushes.clear()
}
