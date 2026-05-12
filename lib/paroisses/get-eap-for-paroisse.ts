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

  // AC-6 : role IN ('pretre','contributeur') ayant cette paroisse
  // dans `paroisse` ou `paroissesContrib`.
  const res = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [
        { role: { in: ['pretre', 'contributeur'] } },
        {
          or: [
            { paroisse: { equals: paroisseId } },
            { paroissesContrib: { contains: paroisseId } },
          ],
        },
      ],
    },
    limit,
    overrideAccess: false,
  })

  return res.docs
}

export async function getEapForParoisse(params: GetEapForParoisseParams): Promise<Utilisateur[]> {
  const { paroisseId, limit = 3 } = params
  try {
    return await unstable_cache(
      async () => _fetchEap(paroisseId, limit),
      ['eap-by-paroisse', String(paroisseId)],
      { tags: ['utilisateurs'] },
    )()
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
