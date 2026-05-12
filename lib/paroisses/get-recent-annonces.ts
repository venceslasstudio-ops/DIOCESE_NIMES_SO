import 'server-only'

import { unstable_cache } from 'next/cache'
import type { Where } from 'payload'
import { getPayload } from '../payload/getPayloadHMR'
import { logger } from '../logger'
import type { Annonce } from '../../payload-types'

export interface GetRecentAnnoncesParams {
  paroisseSlug: string
  limit?: number
}

function buildWhere(paroisseSlug: string): Where {
  return {
    and: [{ statut: { equals: 'published' } }, { 'paroisse.slug': { equals: paroisseSlug } }],
  }
}

const _fetchRecentAnnonces = async (paroisseSlug: string, limit: number): Promise<Annonce[]> => {
  const payload = await getPayload()
  const res = await payload.find({
    collection: 'annonces',
    where: buildWhere(paroisseSlug),
    sort: '-publishedAt',
    depth: 1,
    limit,
    overrideAccess: false,
  })
  return res.docs
}

const fetchRecentAnnonces = unstable_cache(_fetchRecentAnnonces, ['recent-annonces-by-paroisse'], {
  tags: ['annonces:published'],
})

export async function getRecentAnnoncesByParoisse(
  params: GetRecentAnnoncesParams,
): Promise<Annonce[]> {
  const { paroisseSlug, limit = 6 } = params
  try {
    return await fetchRecentAnnonces(paroisseSlug, limit)
  } catch (err) {
    logger.warn(
      {
        source: 'paroisse',
        op: 'getRecentAnnonces',
        paroisseSlug,
        err: err instanceof Error ? err.message : String(err),
      },
      'paroisse.fetch_fail',
    )
    return []
  }
}
