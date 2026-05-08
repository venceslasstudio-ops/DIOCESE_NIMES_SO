import { getPayload } from '../payload/getPayloadHMR'
import type { Annonce } from '../../payload-types'

export interface AnnonceDetailResult {
  annonce: Annonce
  autresAnnonces: Annonce[]
}

export async function getAnnonceBySlug(slug: string): Promise<AnnonceDetailResult | null> {
  const payload = await getPayload()

  const result = await payload.find({
    collection: 'annonces',
    where: {
      and: [
        { slug: { equals: slug } },
        { statut: { equals: 'published' } },
      ],
    },
    depth: 2,
    limit: 1,
    overrideAccess: false,
  })

  const annonce = result.docs[0] ?? null

  if (!annonce) return null

  // Annonce expirée = inaccessible
  if (annonce.dateExpiration && new Date(annonce.dateExpiration) < new Date()) {
    return null
  }

  const paroisseId =
    typeof annonce.paroisse === 'number' ? annonce.paroisse : annonce.paroisse.id

  const autresResult = await payload.find({
    collection: 'annonces',
    where: {
      and: [
        { statut: { equals: 'published' } },
        { id: { not_equals: annonce.id } },
        ...(paroisseId ? [{ paroisse: { equals: paroisseId } }] : []),
      ],
    },
    sort: '-publishedAt',
    depth: 1,
    limit: 3,
    overrideAccess: false,
  })

  return { annonce, autresAnnonces: autresResult.docs }
}

export async function getPublishedAnnonceSlugs(): Promise<string[]> {
  const payload = await getPayload()

  const result = await payload.find({
    collection: 'annonces',
    where: { statut: { equals: 'published' } },
    select: { slug: true },
    limit: 1000,
    overrideAccess: false,
  })

  return result.docs
    .map((d) => d.slug)
    .filter((s): s is string => typeof s === 'string' && s.length > 0)
}
