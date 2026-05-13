import type { Evenement } from '@/payload-types'
import {
  lexicalToSearchBody,
  resolveParoisseSlug,
  dateToTimestamp,
  buildSearchDoc,
} from './helpers'
import type { SearchDocument } from '../provider'

/**
 * Mappe un Événement Payload vers un SearchDocument.
 * Retourne `null` si l'événement n'est pas publié.
 * Pour les événements avec plusieurs paroisses, on prend la première pour filtrage.
 */
export function evenementToSearchDoc(doc: Evenement): SearchDocument | null {
  const statut = doc.statut
  if (statut !== 'published') return null

  // Prendre la première paroisse pour le filtrage (la plupart des événements ont 1 paroisse)
  const firstParoisse = Array.isArray(doc.paroisses) ? doc.paroisses[0] : undefined
  const paroisseSlug = resolveParoisseSlug(firstParoisse)

  const body = doc.description ? lexicalToSearchBody(doc.description) : doc.titre

  const publishedAt = dateToTimestamp(doc.dateDebut) || dateToTimestamp(doc.createdAt) || Date.now()

  return buildSearchDoc({
    id: doc.id,
    indexName: 'evenements',
    title: doc.titre,
    body,
    url: `/communaute/calendrier/${String(doc.slug ?? doc.id)}`,
    publishedAt,
    paroisseSlug,
    categorie: doc.categorie,
    extra: {
      lieu: doc.lieu ?? undefined,
      categorieSpeciale: doc.categorieSpeciale ?? undefined,
    },
  })
}
