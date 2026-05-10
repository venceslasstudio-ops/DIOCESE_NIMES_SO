// Requête Payload pour le feed petites annonces — Server-side uniquement

import type { Where } from 'payload'
import { getPayload } from '../payload/getPayloadHMR'
import type {
  PetiteAnnonceFeedCursor,
  PetiteAnnonceFeedParams,
} from './petites-annonces-params'
import { encodeCursor } from './petites-annonces-params'

export const PETITES_ANNONCES_PAGE_SIZE = 12

import type { PetitesAnnonce } from '../../payload-types'

export interface PetiteAnnonceFeedResult {
  docs: PetitesAnnonce[]
  nextCursor: string | null
  hasMore: boolean
}

export async function getPetitesAnnoncesFeed(
  params: PetiteAnnonceFeedParams,
  cursor?: PetiteAnnonceFeedCursor | null,
): Promise<PetiteAnnonceFeedResult> {
  const payload = await getPayload()
  const now = new Date().toISOString()

  const conditions: Where[] = [
    { statut: { equals: 'publiee' } },
    { dateExpiration: { greater_than_equal: now } },
  ]

  if (params.paroisse && params.paroisse !== 'toutes') {
    const paroisseResult = await payload.find({
      collection: 'paroisses',
      where: { slug: { equals: params.paroisse } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const paroisseDoc = paroisseResult.docs[0]
    if (paroisseDoc) {
      conditions.push({ paroisse: { equals: paroisseDoc.id } })
    }
  }

  if (params.categorie) {
    conditions.push({ categorie: { equals: params.categorie } })
  }

  if (cursor) {
    conditions.push({
      or: [
        { datePublication: { less_than: cursor.publishedAt } },
        {
          and: [
            { datePublication: { equals: cursor.publishedAt } },
            { id: { less_than: cursor.id } },
          ],
        },
      ],
    })
  }

  const result = await payload.find({
    collection: 'petites-annonces',
    where: { and: conditions },
    sort: '-datePublication',
    limit: PETITES_ANNONCES_PAGE_SIZE + 1,
    depth: 1,
    overrideAccess: false,
  })

  const allDocs = result.docs
  const hasMore = allDocs.length > PETITES_ANNONCES_PAGE_SIZE
  const docs = hasMore ? allDocs.slice(0, PETITES_ANNONCES_PAGE_SIZE) : allDocs

  const last = docs[docs.length - 1]
  const lastDate = (last?.datePublication as string | undefined) ?? undefined
  const nextCursor =
    hasMore && lastDate && last
      ? encodeCursor({ publishedAt: lastDate, id: (last as { id: number }).id })
      : null

  return { docs, nextCursor, hasMore }
}
