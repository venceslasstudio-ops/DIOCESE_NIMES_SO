/* eslint-disable @typescript-eslint/no-unnecessary-condition */
import { getPayload } from '@/lib/payload/getPayloadHMR'
import type { Evenement } from '@/payload-types'

export async function getEvenementBySlug(slug: string): Promise<Evenement | null> {
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'evenements',
    where: {
      and: [{ slug: { equals: slug } }, { statut: { not_equals: 'draft' } }],
    },
    limit: 1,
    depth: 1,
  })
  return (docs[0] as unknown as Evenement) ?? null
}
