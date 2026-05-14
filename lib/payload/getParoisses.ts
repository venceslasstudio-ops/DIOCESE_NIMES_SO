import { unstable_cache } from 'next/cache'
import type { Paroisse } from '../../payload-types'
import { getPayload } from './getPayloadHMR'

export const getAllParoisses = unstable_cache(
  async (): Promise<Paroisse[]> => {
    const payload = await getPayload()
    const res = await payload.find({
      collection: 'paroisses',
      limit: 50,
      sort: 'ordreAffichage',
      overrideAccess: false,
    })
    return res.docs
  },
  ['paroisses'],
  { tags: ['paroisses'], revalidate: 3600 },
)

export const getParoisseBySlug = unstable_cache(
  async (slug: string): Promise<Paroisse> => {
    const payload = await getPayload()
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
  { tags: ['paroisses'], revalidate: 3600 },
)

type Horaires = NonNullable<Paroisse['horairesEte']>

export function getCurrentHoraires(
  p: Pick<Paroisse, 'horairesActifs' | 'horairesEte' | 'horairesHiver'>,
): Horaires | null | undefined {
  return p.horairesActifs === 'ete' ? p.horairesEte : p.horairesHiver
}
