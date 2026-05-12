import 'server-only'

import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'

import { logger } from '../logger'
import type { Utilisateur, Paroisse } from '../../payload-types'

export type TeamMember = Pick<
  Utilisateur,
  | 'id'
  | 'nom'
  | 'slug'
  | 'jobTitle'
  | 'photoUrl'
  | 'photoSaintSlug'
  | 'categoriePastorale'
  | 'ordreAffichage'
> & {
  paroisse?: { id: number; slug: string; nom: string } | null
  paroissesAffichagePublic?: { id: number; slug: string; nom: string }[] | null
}

async function _fetchTeamMembers(): Promise<TeamMember[]> {
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [
        { publicProfile: { equals: true } },
        { archived: { not_equals: true } },
        {
          or: [
            { suspendedUntil: { exists: false } },
            { suspendedUntil: { less_than_equal: new Date().toISOString() } },
          ],
        },
      ],
    },
    sort: 'ordreAffichage',
    limit: 500,
    depth: 1,
    overrideAccess: true,
  })

  // Garde-fou côté JS : le WHERE Payload filtre déjà suspendedUntil,
  // mais un décalage horaire serveur/DB peut fausser la comparaison SQL.
  const now = new Date()

  return docs
    .filter((u) => {
      const suspended = u.suspendedUntil
      if (suspended && new Date(suspended) > now) return false
      return true
    })
    .map((u) => {
      const user = u
      return {
        id: user.id,
        nom: user.nom,
        slug: user.slug,
        jobTitle: user.jobTitle,
        photoUrl: user.photoUrl,
        photoSaintSlug: user.photoSaintSlug,
        categoriePastorale: user.categoriePastorale,
        ordreAffichage: user.ordreAffichage,
        paroisse: user.paroisse
          ? typeof user.paroisse === 'object'
            ? {
                id: user.paroisse.id,
                slug: user.paroisse.slug,
                nom: user.paroisse.nom,
              }
            : null
          : null,
        paroissesAffichagePublic:
          user.paroissesAffichagePublic
            ?.filter((p): p is Paroisse => typeof p === 'object')
            .map((p) => ({ id: p.id, slug: p.slug, nom: p.nom })) ?? null,
      }
    })
    .sort((a, b) => {
      const ordreA = a.ordreAffichage ?? 999
      const ordreB = b.ordreAffichage ?? 999
      if (ordreA !== ordreB) return ordreA - ordreB
      return a.nom.localeCompare(b.nom, 'fr')
    })
}

const fetchTeamMembers = unstable_cache(_fetchTeamMembers, ['equipe:all'], {
  tags: ['equipe:all'],
  revalidate: 1800,
})

export async function getAllTeamMembers(): Promise<TeamMember[]> {
  try {
    return await fetchTeamMembers()
  } catch (err) {
    logger.warn(
      { op: 'getAllTeamMembers', err: err instanceof Error ? err.message : String(err) },
      'equipe.fetch_fail',
    )
    return []
  }
}
