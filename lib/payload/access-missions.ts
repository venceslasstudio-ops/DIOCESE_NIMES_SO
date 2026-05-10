import type { Access, Where } from 'payload'

import { isSuperAdmin, isPretre, isContributeur, isModerateur } from './access'

export const missionRead: Access = ({ req: { user } }) => {
  if (!user) {
    const result: Where = {
      and: [{ statut: { in: ['ouverte', 'pourvue'] } }],
    }
    return result
  }
  if (isSuperAdmin(user) || isPretre(user) || isModerateur(user)) {
    return true
  }
  const result: Where = {
    and: [{ statut: { in: ['ouverte', 'pourvue'] } }],
  }
  return result
}

export const missionCreate: Access = ({ req: { user } }) => {
  if (!user) return false
  return isSuperAdmin(user) || isPretre(user) || isContributeur(user)
}

export const missionUpdate: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user) || isPretre(user)) return true
  if (!isContributeur(user)) return false

  const slugs = (user.paroissesContrib ?? [])
    .map((p) => (typeof p === 'object' && 'slug' in p ? (p as { slug?: string }).slug : undefined))
    .filter((s): s is string => typeof s === 'string')
  if (slugs.length === 0) return false

  const result: Where = {
    'paroisse.slug': { in: slugs },
  }
  return result
}

export const missionDelete: Access = ({ req: { user } }) => {
  if (!user) return false
  return isSuperAdmin(user)
}
