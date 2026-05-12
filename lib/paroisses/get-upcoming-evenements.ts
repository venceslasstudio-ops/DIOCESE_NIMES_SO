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

export async function getUpcomingEvenementsByParoisse(
  params: GetUpcomingEvenementsParams,
): Promise<Evenement[]> {
  const { paroisseSlug, limit = 6, days = 30 } = params
  try {
    return await unstable_cache(
      async () => _fetchUpcomingEvenements(paroisseSlug, limit, days),
      ['upcoming-evenements-by-paroisse', paroisseSlug],
      { tags: [`evenements:paroisse:${paroisseSlug}`] },
    )()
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
