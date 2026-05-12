import { getPayload } from 'payload'
import config from '@payload-config'
import type { Homelie } from '@/payload-types'

export type HomelieTeaser = Pick<Homelie, 'id' | 'titre' | 'slug' | 'date'> & {
  paroisse?: { id: number; slug: string; nom: string } | null
}

/**
 * Récupère les 3 dernières homélies publiées d'un prêtre (par nom).
 */
export async function getHomeliesByAuthor(pretreNom: string): Promise<HomelieTeaser[]> {
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'homelies',
    where: {
      and: [
        { pretre: { equals: pretreNom } },
        { date: { less_than_equal: new Date().toISOString() } },
      ],
    },
    sort: '-date',
    limit: 3,
    depth: 1,
    overrideAccess: true,
  })

  return docs as unknown as HomelieTeaser[]
}
