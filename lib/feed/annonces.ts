// Requête Payload pour le feed annonces — Server-side uniquement

import type { Where } from 'payload'
import { getPayload } from '../payload/getPayloadHMR'
import type { FeedCursor, FeedParams } from './params'
import { encodeCursor } from './params'
import type { Annonce } from '../../payload-types'

export const FEED_PAGE_SIZE = 12

export interface AnnonceFeedResult {
  docs: Annonce[]
  nextCursor: string | null
  hasMore: boolean
}

export async function getAnnoncesFeed(
  params: FeedParams,
  cursor?: FeedCursor | null,
): Promise<AnnonceFeedResult> {
  const payload = await getPayload()

  const conditions: Where[] = [{ statut: { equals: 'published' } }]

  if (params.paroisse && params.paroisse !== 'toutes') {
    // Filtre par slug de paroisse via relation
    conditions.push({ 'paroisse.slug': { equals: params.paroisse } })
  }

  if (params.categorie) {
    conditions.push({ categorie: { equals: params.categorie } })
  }

  if (cursor) {
    conditions.push({
      or: [
        { publishedAt: { less_than: cursor.publishedAt } },
        {
          and: [
            { publishedAt: { equals: cursor.publishedAt } },
            { id: { less_than: cursor.id } },
          ],
        },
      ],
    })
  }

  const result = await payload.find({
    collection: 'annonces',
    where: { and: conditions },
    sort: '-publishedAt',
    limit: FEED_PAGE_SIZE + 1,
    depth: 1,
    overrideAccess: false,
  })

  const allDocs = result.docs
  const hasMore = allDocs.length > FEED_PAGE_SIZE
  const docs = hasMore ? allDocs.slice(0, FEED_PAGE_SIZE) : allDocs

  const last = docs[docs.length - 1]
  const nextCursor =
    hasMore && last?.publishedAt
      ? encodeCursor({ publishedAt: last.publishedAt, id: last.id })
      : null

  return { docs, nextCursor, hasMore }
}
