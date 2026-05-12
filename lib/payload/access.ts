import type { Access, FieldAccess } from 'payload'

import type { Utilisateur } from '../../payload-types'

/**
 * Helpers RBAC + access control multi-paroisse.
 *
 * Toutes les collections multi-paroisse (Annonces, Événements, Homélies,
 * Vie de la paroisse, Groupes, Missions, etc.) consomment
 * `accessControlMultiParoisse(slug)` pour hériter d'une sécurité uniforme :
 *
 *   - super-admin / pretre : full
 *   - contributeur : write sur ses paroisses uniquement (filtre `where`)
 *   - moderateur : read + verify
 *   - utilisateur-verifie / utilisateur : read seulement
 */

type MaybeUser =
  | (Partial<Utilisateur> & { id?: string | number; role?: string | null })
  | null
  | undefined

const userRole = (u: MaybeUser): string | undefined => {
  if (!u) return undefined
  return typeof u.role === 'string' ? u.role : undefined
}

export const isSuperAdmin = (u: MaybeUser): boolean => userRole(u) === 'super-admin'
export const isPretre = (u: MaybeUser): boolean => userRole(u) === 'pretre'
export const isContributeur = (u: MaybeUser): boolean => userRole(u) === 'contributeur'
export const isModerateur = (u: MaybeUser): boolean => userRole(u) === 'moderateur'

export const canPublish = (u: MaybeUser): boolean =>
  ['super-admin', 'pretre'].includes(userRole(u) ?? '')

export const canDraft = (u: MaybeUser): boolean =>
  ['super-admin', 'pretre', 'contributeur'].includes(userRole(u) ?? '')

export const canModerate = (u: MaybeUser): boolean =>
  ['super-admin', 'pretre', 'moderateur'].includes(userRole(u) ?? '')

export const isVerifie = (u: MaybeUser): boolean =>
  userRole(u) === 'utilisateur-verifie' || canPublish(u)

export const isStaff = (u: MaybeUser): boolean =>
  ['super-admin', 'pretre', 'contributeur', 'moderateur'].includes(userRole(u) ?? '')

/**
 * Extrait les slugs (string) de paroisses depuis le champ `paroissesContrib`
 * d'un utilisateur. Tolère soit des ids (number) soit des objets `Paroiss`
 * (depth ≥ 1) — retourne uniquement les slugs résolus.
 */
export function paroissesContribSlugs(u: MaybeUser): string[] {
  const list = u?.paroissesContrib
  if (!Array.isArray(list)) return []
  return list
    .map((p) => (typeof p === 'object' && 'slug' in p ? (p as { slug?: string }).slug : undefined))
    .filter((s): s is string => typeof s === 'string')
}

export function canAccessParoisse(u: MaybeUser, slug: string): boolean {
  if (!u) return false
  if (isSuperAdmin(u) || isPretre(u)) return true
  if (isContributeur(u)) return paroissesContribSlugs(u).includes(slug)
  return false
}

/**
 * Factory : access control standard pour une collection multi-paroisse
 * (qui possède un champ `paroisse: relation → paroisses`).
 *
 * - read : public
 * - create : staff (canDraft)
 * - update : super-admin/pretre full ; contributeur restreint via where
 * - delete : super-admin/pretre uniquement
 */
export const accessControlMultiParoisse = (): {
  read: Access
  create: Access
  update: Access
  delete: Access
} => ({
  read: () => true,
  create: ({ req: { user } }) => canDraft(user),
  update: ({ req: { user } }) => {
    const u = user as MaybeUser
    if (canPublish(u)) return true
    if (!canDraft(u)) return false
    const slugs = paroissesContribSlugs(u)
    if (slugs.length === 0) return false
    return {
      'paroisse.slug': { in: slugs },
    }
  },
  delete: ({ req: { user } }) => canPublish(user),
})

/**
 * fieldAccess utilitaire : super-admin uniquement.
 */
export const fieldSuperAdminOnly: FieldAccess = ({ req: { user } }) => isSuperAdmin(user)

/**
 * fieldAccess : super-admin OU modérateur (typiquement pour `verifie`).
 */
export const fieldSuperAdminOrModerateur: FieldAccess = ({ req: { user } }) => {
  const u = user as MaybeUser
  return isSuperAdmin(u) || isModerateur(u)
}

/**
 * fieldAccess : super-admin OU l'utilisateur lui-même.
 * Typiquement pour `jobTitle` sur le profil public.
 */
export const fieldSelfOrSuperAdmin: FieldAccess = ({ req: { user }, id }) => {
  if (!user) return false
  if (isSuperAdmin(user)) return true
  return id !== undefined && String(id) === String(user.id)
}
