import { getPayload } from 'payload'
import config from '@payload-config'
import type { Annonce } from '@/payload-types'

export type AnnonceTeaser = Pick<Annonce, 'id' | 'titre' | 'slug' | 'publishedAt' | 'statut'> & {
  paroisse?: { id: number; slug: string; nom: string } | null
}

/**
 * Récupère les 3 dernières annonces publiées d'un auteur (par userId).
 */
export async function getAnnoncesByAuthor(userId: number): Promise<AnnonceTeaser[]> {
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'annonces',
    where: {
      and: [{ auteur: { equals: userId } }, { statut: { equals: 'published' } }],
    },
    sort: '-publishedAt',
    limit: 3,
    depth: 1,
    overrideAccess: true,
  })

  return docs as unknown as AnnonceTeaser[]
}
