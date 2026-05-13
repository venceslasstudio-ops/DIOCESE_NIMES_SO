import type { Homelie } from '@/payload-types'
import {
  lexicalToSearchBody,
  resolveParoisseSlug,
  dateToTimestamp,
  buildSearchDoc,
} from './helpers'
import type { SearchDocument } from '../provider'

/**
 * Mappe une Homélie Payload vers un SearchDocument.
 * Les homélies n'ont pas de statut — elles sont toujours publiées une fois créées.
 */
export function homelieToSearchDoc(doc: Homelie): SearchDocument | null {
  const paroisseSlug = resolveParoisseSlug(doc.paroisse)

  // Utiliser transcript (Lexical) s'il existe, sinon fallback sur titre
  const body = doc.transcript ? lexicalToSearchBody(doc.transcript) : doc.titre

  const publishedAt = dateToTimestamp(doc.date) || dateToTimestamp(doc.createdAt) || Date.now()

  return buildSearchDoc({
    id: doc.id,
    indexName: 'homelies',
    title: doc.titre,
    body,
    url: `/prier/homelies/${String(doc.slug ?? doc.id)}`,
    publishedAt,
    paroisseSlug,
    extra: {
      pretre: doc.pretre,
    },
  })
}
