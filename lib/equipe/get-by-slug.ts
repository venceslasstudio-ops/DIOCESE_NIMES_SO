import { getPayload } from 'payload'
import config from '@payload-config'
import type { Utilisateur } from '@/payload-types'

/**
 * Liste tous les slugs publics actifs pour SSG.
 */
export async function getAllPublicSlugs(): Promise<string[]> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [
        { publicProfile: { equals: true } },
        { slug: { exists: true } },
        { archived: { not_equals: true } },
        {
          or: [
            { suspendedUntil: { exists: false } },
            { suspendedUntil: { less_than_equal: new Date().toISOString() } },
          ],
        },
      ],
    },
    limit: 500,
    depth: 0,
    select: { slug: true },
    overrideAccess: true,
  })
  return docs
    .map((u) => (u as unknown as Record<string, unknown>).slug as string | undefined)
    .filter((s): s is string => typeof s === 'string' && s.length > 0)
}

export type PublicProfileUser = Pick<
  Utilisateur,
  | 'id'
  | 'nom'
  | 'slug'
  | 'jobTitle'
  | 'bioPublique'
  | 'bio'
  | 'photoUrl'
  | 'photoSaintSlug'
  | 'role'
  | 'categoriePastorale'
  | 'dateOrdination'
  | 'champsCustom'
  | 'publicProfile'
  | 'archived'
  | 'suspendedUntil'
> & {
  paroisse?: {
    id: number
    slug: string
    nom: string
    email?: string | null
    telephone?: string | null
  } | null
  paroissesAffichagePublic?: { id: number; slug: string; nom: string }[] | null
  paroissesContrib?: { id: number; slug: string; nom: string }[] | null
}

/**
 * Récupère un utilisateur par son slug public.
 * Retourne null si le profil n'est pas public, archivé ou suspendu.
 */
export async function getBySlug(slug: string): Promise<PublicProfileUser | null> {
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [
        { slug: { equals: slug } },
        { publicProfile: { equals: true } },
        { archived: { not_equals: true } },
      ],
    },
    limit: 1,
    depth: 2,
    overrideAccess: true,
  })

  if (docs.length === 0) return null

  const user = docs[0] as unknown as PublicProfileUser

  // Vérification suspension active
  if (user.suspendedUntil && new Date(user.suspendedUntil) > new Date()) {
    return null
  }

  return user
}
