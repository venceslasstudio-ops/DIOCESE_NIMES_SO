import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { logger } from '@/lib/logger'
import { enqueueIndex } from '@/lib/search/index-queue'

const SEARCHABLE_COLLECTIONS = new Set(['annonces', 'homelies', 'evenements', 'groupes'])

/**
 * Hook afterChange générique pour indexation Meilisearch.
 * Fire-and-forget : n'attend pas la fin de l'indexation pour libérer le save.
 *
 * Logique :
 *   - create / update + statut publié → enqueue upsert
 *   - update + passage publié → draft/unpublished → enqueue delete
 */
export const searchIndexAfterChange: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  collection,
}) => {
  try {
    if (!SEARCHABLE_COLLECTIONS.has(collection.slug)) return

    const rawId = (doc as Record<string, unknown>).id
    const docId = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId) : ''
    if (!docId) return

    const currentStatut = extractStatut(doc)
    const previousStatut = previousDoc ? extractStatut(previousDoc) : undefined

    const wasPublished = isPublished(collection.slug, previousStatut)
    const isPublishedNow = isPublished(collection.slug, currentStatut)

    if (isPublishedNow) {
      enqueueIndex({ collection: collection.slug, docId, action: 'upsert' })
    } else if (wasPublished) {
      enqueueIndex({ collection: collection.slug, docId, action: 'delete' })
    }
  } catch (err) {
    const rawId = (doc as Record<string, unknown>).id
    logger.error(
      { err, collection: collection.slug, docId: rawId },
      'search.hook.afterChange.error',
    )
  }
}

/**
 * Hook afterDelete générique pour suppression immédiate de l'index.
 */
export const searchIndexAfterDelete: CollectionAfterDeleteHook = ({ doc, collection }) => {
  try {
    if (!SEARCHABLE_COLLECTIONS.has(collection.slug)) return

    const rawId = (doc as Record<string, unknown>).id
    const docId = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId) : ''
    if (!docId) return

    enqueueIndex({ collection: collection.slug, docId, action: 'delete' })
  } catch (err) {
    const rawId = (doc as Record<string, unknown>).id
    logger.error(
      { err, collection: collection.slug, docId: rawId },
      'search.hook.afterDelete.error',
    )
  }
}

function extractStatut(doc: unknown): string | undefined {
  if (!doc || typeof doc !== 'object') return undefined
  const s = (doc as Record<string, unknown>).statut
  return typeof s === 'string' ? s : undefined
}

/**
 * Détermine si un statut considère le document comme publié pour la recherche.
 * Les homélies n'ont pas de statut : elles sont toujours publiées.
 */
function isPublished(collectionSlug: string, statut: string | undefined): boolean {
  if (collectionSlug === 'homelies') return true
  return statut === 'published'
}
