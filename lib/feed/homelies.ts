// Requête Payload pour le feed homélies — Server-side uniquement

import type { Where } from 'payload'
import { getPayload } from '../payload/getPayloadHMR'
import type { HomeliesCursor, HomeliesParams } from './params-homelies'
import { encodeHomeliesCursor } from './params-homelies'
import type { Homelie } from '../../payload-types'

export const HOMELIES_PAGE_SIZE = 12

export interface HomeliesFeedResult {
  docs: Homelie[]
  nextCursor: string | null
  hasMore: boolean
}

export async function getHomeliesFeed(
  params: HomeliesParams,
  cursor?: HomeliesCursor | null,
): Promise<HomeliesFeedResult> {
  const payload = await getPayload()

  const conditions: Where[] = []

  if (params.paroisse && params.paroisse !== 'toutes') {
    // Filtre par slug de paroisse via relation
    conditions.push({ 'paroisse.slug': { equals: params.paroisse } })
  }

  if (params.pretre) {
    conditions.push({ pretre: { equals: params.pretre } })
  }

  if (cursor) {
    conditions.push({
      or: [
        { date: { less_than: cursor.date } },
        {
          and: [{ date: { equals: cursor.date } }, { id: { less_than: cursor.id } }],
        },
      ],
    })
  }

  const result = await payload.find({
    collection: 'homelies',
    where: conditions.length > 0 ? { and: conditions } : undefined,
    sort: '-date', // descending date
    limit: HOMELIES_PAGE_SIZE + 1,
    depth: 1, // To resolve the relation
    overrideAccess: false,
  })

  const allDocs = result.docs
  const hasMore = allDocs.length > HOMELIES_PAGE_SIZE
  const docs = hasMore ? allDocs.slice(0, HOMELIES_PAGE_SIZE) : allDocs

  const last = docs[docs.length - 1]
  const nextCursor =
    hasMore && last?.date ? encodeHomeliesCursor({ date: last.date, id: last.id }) : null

  return { docs, nextCursor, hasMore }
}

export async function getHomelieBySlug(slug: string): Promise<Homelie | null> {
  const payload = await getPayload()

  const result = await payload.find({
    collection: 'homelies',
    where: { slug: { equals: slug } },
    depth: 1, // we need media audio details
    overrideAccess: false,
  })

  return result.docs.length > 0 ? (result.docs[0] ?? null) : null
}
