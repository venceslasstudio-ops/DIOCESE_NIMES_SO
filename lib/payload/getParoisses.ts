import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'

import config from '../../payload.config'
import type { Paroiss } from '../../payload-types'

export const getAllParoisses = unstable_cache(
  async (): Promise<Paroiss[]> => {
    const payload = await getPayload({ config })
    const res = await payload.find({
      collection: 'paroisses',
      limit: 50,
      sort: 'ordreAffichage',
      overrideAccess: false,
    })
    return res.docs
  },
  ['paroisses'],
  { tags: ['paroisses'] },
)

export const getParoisseBySlug = unstable_cache(
  async (slug: string): Promise<Paroiss> => {
    const payload = await getPayload({ config })
    const res = await payload.find({
      collection: 'paroisses',
      where: { slug: { equals: slug } },
      limit: 1,
      overrideAccess: false,
    })
    const doc = res.docs[0]
    if (!doc) {
      throw new Error(`Paroisse non trouvée : ${slug}`)
    }
    return doc
  },
  ['paroisses-by-slug'],
  { tags: ['paroisses'] },
)

type Horaires = NonNullable<Paroiss['horairesEte']>

export function getCurrentHoraires(p: Pick<Paroiss, 'horairesActifs' | 'horairesEte' | 'horairesHiver'>): Horaires | null | undefined {
  return p.horairesActifs === 'ete' ? p.horairesEte : p.horairesHiver
}
