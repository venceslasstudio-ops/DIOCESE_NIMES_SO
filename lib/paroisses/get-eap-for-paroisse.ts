import 'server-only'

import { unstable_cache } from 'next/cache'
import { getPayload } from '../payload/getPayloadHMR'
import { logger } from '../logger'
import type { Utilisateur } from '../../payload-types'

export interface GetEapForParoisseParams {
  paroisseId: number
  limit?: number
}

const _fetchEap = async (paroisseId: number, limit: number): Promise<Utilisateur[]> => {
  const payload = await getPayload()

  // Story 7.9 n'a pas encore créé publicProfile / jobTitle.
  // Fallback : uniquement les prêtres rattachés à cette paroisse.
  const res = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [{ role: { equals: 'pretre' } }, { paroisse: { equals: paroisseId } }],
    },
    limit,
    overrideAccess: false,
  })

  return res.docs
}

const fetchEap = unstable_cache(_fetchEap, ['eap-by-paroisse'], { tags: ['utilisateurs'] })

export async function getEapForParoisse(params: GetEapForParoisseParams): Promise<Utilisateur[]> {
  const { paroisseId, limit = 3 } = params
  try {
    return await fetchEap(paroisseId, limit)
  } catch (err) {
    logger.warn(
      {
        source: 'paroisse',
        op: 'getEapForParoisse',
        paroisseId,
        err: err instanceof Error ? err.message : String(err),
      },
      'paroisse.fetch_fail',
    )
    return []
  }
}
