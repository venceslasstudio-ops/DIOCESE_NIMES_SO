import type { Groupe } from '@/payload-types'
import {
  lexicalToSearchBody,
  resolveParoisseSlug,
  dateToTimestamp,
  buildSearchDoc,
} from './helpers'
import type { SearchDocument } from '../provider'

/**
 * Mappe un Groupe Payload vers un SearchDocument.
 * Retourne `null` si le groupe n'est pas publié.
 */
export function groupeToSearchDoc(doc: Groupe): SearchDocument | null {
  const statut = doc.statut
  if (statut !== 'published') return null

  const paroisseSlug = resolveParoisseSlug(doc.paroisse)

  const body = doc.description ? lexicalToSearchBody(doc.description) : doc.nom

  const publishedAt = dateToTimestamp(doc.createdAt) || Date.now()

  return buildSearchDoc({
    id: doc.id,
    indexName: 'groupes',
    title: doc.nom,
    body,
    url: `/communaute/groupes/${String(doc.slug ?? doc.id)}`,
    publishedAt,
    paroisseSlug,
    categorie: doc.categorieGroupe,
    extra: {
      actif: doc.actif ?? undefined,
    },
  })
}
