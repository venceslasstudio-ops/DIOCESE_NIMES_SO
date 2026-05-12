import 'server-only'

import { unstable_cache } from 'next/cache'
import { addDays, startOfDay } from 'date-fns'
import type { Where } from 'payload'
import { getPayload } from '../payload/getPayloadHMR'
import { logger } from '../logger'
import type { Evenement } from '../../payload-types'

export interface GetUpcomingEvenementsParams {
  paroisseSlug: string
  limit?: number
  days?: number
}

function buildWhere(paroisseSlug: string, days: number): Where {
  const now = new Date().toISOString()
  const end = addDays(startOfDay(new Date()), days).toISOString()

  return {
    and: [
      { statut: { equals: 'published' } },
      { dateDebut: { greater_than_equal: now } },
      { dateDebut: { less_than_equal: end } },
      { 'paroisses.slug': { equals: paroisseSlug } },
    ],
  }
}

const _fetchUpcomingEvenements = async (
  paroisseSlug: string,
  limit: number,
  days: number,
): Promise<Evenement[]> => {
  const payload = await getPayload()
  const res = await payload.find({
    collection: 'evenements',
    where: buildWhere(paroisseSlug, days),
    sort: 'dateDebut',
    depth: 1,
    limit,
    overrideAccess: false,
  })
  return res.docs
}

const fetchUpcomingEvenements = unstable_cache(
  _fetchUpcomingEvenements,
  ['upcoming-evenements-by-paroisse'],
  { tags: ['evenements:upcoming'] },
)

export async function getUpcomingEvenementsByParoisse(
  params: GetUpcomingEvenementsParams,
): Promise<Evenement[]> {
  const { paroisseSlug, limit = 6, days = 30 } = params
  try {
    return await fetchUpcomingEvenements(paroisseSlug, limit, days)
  } catch (err) {
    logger.warn(
      {
        source: 'paroisse',
        op: 'getUpcomingEvenements',
        paroisseSlug,
        err: err instanceof Error ? err.message : String(err),
      },
      'paroisse.fetch_fail',
    )
    return []
  }
}
