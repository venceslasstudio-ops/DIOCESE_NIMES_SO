import type { Annonce } from '@/payload-types'
import {
  lexicalToSearchBody,
  resolveParoisseSlug,
  dateToTimestamp,
  buildSearchDoc,
} from './helpers'
import type { SearchDocument } from '../provider'

/**
 * Mappe une Annonce Payload vers un SearchDocument.
 * Retourne `null` si l'annonce n'est pas publiée (draft/review/archived).
 */
export function annonceToSearchDoc(doc: Annonce): SearchDocument | null {
  const statut = doc.statut
  if (statut !== 'published') return null

  const paroisseSlug = resolveParoisseSlug(doc.paroisse)
  const body = lexicalToSearchBody(doc.contenu)
  const publishedAt =
    dateToTimestamp(doc.publishedAt) || dateToTimestamp(doc.createdAt) || Date.now()

  return buildSearchDoc({
    id: doc.id,
    indexName: 'annonces',
    title: doc.titre,
    body,
    url: `/annonces/${String(doc.slug ?? doc.id)}`,
    publishedAt,
    paroisseSlug,
    categorie: doc.categorie,
    extra: {
      extrait: doc.extrait ?? undefined,
    },
  })
}
