import { getPayload } from '../payload/getPayloadHMR'
import type { Groupe } from '../../payload-types'

export async function getGroupeBySlug(slug: string): Promise<Groupe | null> {
  const payload = await getPayload()

  const result = await payload.find({
    collection: 'groupes',
    where: {
      and: [
        { slug: { equals: slug } },
        { statut: { equals: 'published' } },
        { actif: { equals: true } },
      ],
    },
    limit: 1,
    depth: 2,
    overrideAccess: false,
  })

  return result.docs[0] ?? null
}
