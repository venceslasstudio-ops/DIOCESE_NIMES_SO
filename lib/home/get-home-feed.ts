import 'server-only'

import { addDays, startOfDay, subDays } from 'date-fns'
import type { Where } from 'payload'
import { unstable_cache } from 'next/cache'

import { getPayload } from '../payload/getPayloadHMR'
import { logger } from '../logger'
import type { Annonce, Evenement, Homelie } from '../../payload-types'
import type { HomeFeedItem, HomeFeedResult } from './types'
import type { FeedType } from './types'
import { decodeHomeCursor, encodeHomeCursor, type HomeCursor } from './cursor'

export interface GetHomeFeedParams {
  paroisseSlug: string
  cursor?: string | null
  type?: FeedType
}

const PAGE_SIZE = 12

function buildAnnonceWhere(paroisseSlug: string): Where {
  const conditions: Where[] = [{ statut: { equals: 'published' } }]

  if (paroisseSlug !== 'toutes') {
    conditions.push({ 'paroisse.slug': { equals: paroisseSlug } })
  }

  return { and: conditions }
}

function buildEvenementWhere(paroisseSlug: string): Where {
  const now = new Date().toISOString()
  const fourteenDaysLater = addDays(startOfDay(new Date()), 14).toISOString()

  const conditions: Where[] = [
    { statut: { equals: 'published' } },
    { dateDebut: { greater_than_equal: now } },
    { dateDebut: { less_than_equal: fourteenDaysLater } },
  ]

  if (paroisseSlug !== 'toutes') {
    conditions.push({ 'paroisses.slug': { equals: paroisseSlug } })
  }

  return { and: conditions }
}

function buildHomelieWhere(paroisseSlug: string): Where {
  const thirtyDaysAgo = subDays(new Date(), 30).toISOString()

  const conditions: Where[] = [{ date: { greater_than_equal: thirtyDaysAgo } }]

  if (paroisseSlug !== 'toutes') {
    conditions.push({ 'paroisse.slug': { equals: paroisseSlug } })
  }

  return { and: conditions }
}

function toAnnonceItem(a: Annonce): HomeFeedItem {
  return {
    kind: 'annonce',
    id: a.id,
    sortDate: a.publishedAt ?? a.createdAt,
    data: a,
  }
}

function toEventItem(e: Evenement): HomeFeedItem {
  return {
    kind: 'evenement',
    id: e.id,
    sortDate: e.dateDebut,
    data: e,
  }
}

function toHomelyItem(h: Homelie): HomeFeedItem {
  return {
    kind: 'homelie',
    id: h.id,
    sortDate: h.date,
    data: h,
  }
}

const _fetchAnnonces = async (paroisseSlug: string): Promise<Annonce[]> => {
  const payload = await getPayload()
  const res = await payload.find({
    collection: 'annonces',
    where: buildAnnonceWhere(paroisseSlug),
    sort: '-publishedAt',
    depth: 1,
    overrideAccess: false,
  })
  return res.docs
}

const _fetchEvenements = async (paroisseSlug: string): Promise<Evenement[]> => {
  const payload = await getPayload()
  const res = await payload.find({
    collection: 'evenements',
    where: buildEvenementWhere(paroisseSlug),
    sort: 'dateDebut',
    depth: 1,
    overrideAccess: false,
  })
  return res.docs
}

const _fetchHomelies = async (paroisseSlug: string): Promise<Homelie[]> => {
  const payload = await getPayload()
  const res = await payload.find({
    collection: 'homelies',
    where: buildHomelieWhere(paroisseSlug),
    sort: '-date',
    depth: 1,
    overrideAccess: false,
  })
  return res.docs
}

const annoncesCacheBySlug: Record<string, ReturnType<typeof unstable_cache>> = {}
const evenementsCacheBySlug: Record<string, ReturnType<typeof unstable_cache>> = {}
const homeliesCacheBySlug: Record<string, ReturnType<typeof unstable_cache>> = {}

function getFetchAnnonces(paroisseSlug: string) {
  annoncesCacheBySlug[paroisseSlug] ??= unstable_cache(
    async () => _fetchAnnonces(paroisseSlug),
    ['home-annonces', paroisseSlug],
    { tags: [`annonces:published:${paroisseSlug}`] },
  )
  return annoncesCacheBySlug[paroisseSlug]
}

function getFetchEvenements(paroisseSlug: string) {
  evenementsCacheBySlug[paroisseSlug] ??= unstable_cache(
    async () => _fetchEvenements(paroisseSlug),
    ['home-evenements', paroisseSlug],
    { tags: [`evenements:upcoming:${paroisseSlug}`] },
  )
  return evenementsCacheBySlug[paroisseSlug]
}

function getFetchHomelies(paroisseSlug: string) {
  homeliesCacheBySlug[paroisseSlug] ??= unstable_cache(
    async () => _fetchHomelies(paroisseSlug),
    ['home-homelies', paroisseSlug],
    { tags: [`homelies:recent:${paroisseSlug}`] },
  )
  return homeliesCacheBySlug[paroisseSlug]
}

async function safeFetchAnnonces(paroisseSlug: string): Promise<Annonce[]> {
  try {
    return (await getFetchAnnonces(paroisseSlug)()) as Annonce[]
  } catch (err) {
    logger.warn(
      {
        source: 'feed',
        op: 'fetchAnnonces',
        paroisseSlug,
        err: err instanceof Error ? err.message : String(err),
      },
      'home.fetch_fail',
    )
    return []
  }
}

async function safeFetchEvenements(paroisseSlug: string): Promise<Evenement[]> {
  try {
    return (await getFetchEvenements(paroisseSlug)()) as Evenement[]
  } catch (err) {
    logger.warn(
      {
        source: 'feed',
        op: 'fetchEvenements',
        paroisseSlug,
        err: err instanceof Error ? err.message : String(err),
      },
      'home.fetch_fail',
    )
    return []
  }
}

async function safeFetchHomelies(paroisseSlug: string): Promise<Homelie[]> {
  try {
    return (await getFetchHomelies(paroisseSlug)()) as Homelie[]
  } catch (err) {
    logger.warn(
      {
        source: 'feed',
        op: 'fetchHomelies',
        paroisseSlug,
        err: err instanceof Error ? err.message : String(err),
      },
      'home.fetch_fail',
    )
    return []
  }
}

function sortItems(items: HomeFeedItem[]): HomeFeedItem[] {
  return [...items].sort((a, b) => {
    if (a.sortDate > b.sortDate) return -1
    if (a.sortDate < b.sortDate) return 1
    return String(b.id).localeCompare(String(a.id))
  })
}

function applyCursor(items: HomeFeedItem[], cursor: HomeCursor | null): HomeFeedItem[] {
  if (!cursor) return items
  return items.filter((item) => {
    if (item.sortDate < cursor.date) return true
    if (item.sortDate > cursor.date) return false
    return item.id < cursor.id
  })
}

export async function getHomeFeed(params: GetHomeFeedParams): Promise<HomeFeedResult> {
  const { paroisseSlug, cursor: rawCursor, type = 'tout' } = params
  const cursor = decodeHomeCursor(rawCursor)

  const [annonces, evenements, homelies] = await Promise.all([
    type === 'tout' || type === 'annonces' ? safeFetchAnnonces(paroisseSlug) : Promise.resolve([]),
    type === 'tout' || type === 'evenements'
      ? safeFetchEvenements(paroisseSlug)
      : Promise.resolve([]),
    type === 'tout' || type === 'homelies' ? safeFetchHomelies(paroisseSlug) : Promise.resolve([]),
  ])

  const items: HomeFeedItem[] = [
    ...annonces.map(toAnnonceItem),
    ...evenements.map(toEventItem),
    ...homelies.map(toHomelyItem),
  ]

  const filtered = applyCursor(items, cursor)
  const sorted = sortItems(filtered)

  const hasMore = sorted.length > PAGE_SIZE
  const docs = hasMore ? sorted.slice(0, PAGE_SIZE) : sorted

  const last = docs[docs.length - 1]
  const nextCursor = hasMore && last ? encodeHomeCursor({ date: last.sortDate, id: last.id }) : null

  return { docs, nextCursor, hasMore }
}
