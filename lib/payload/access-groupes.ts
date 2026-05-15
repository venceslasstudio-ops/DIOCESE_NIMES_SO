import type { Access, Where } from 'payload'

import {
  isContributeur,
  isModerateur,
  isPretre,
  isSuperAdmin,
  paroissesContribSlugs,
} from './access'

export const groupeRead: Access = ({ req: { user } }) => {
  if (!user) {
    const result: Where = {
      and: [{ statut: { equals: 'published' } }, { actif: { equals: true } }],
    }
    return result
  }
  if (isSuperAdmin(user) || isPretre(user) || isModerateur(user) || isContributeur(user)) {
    return true
  }
  const result: Where = {
    and: [{ statut: { equals: 'published' } }, { actif: { equals: true } }],
  }
  return result
}

export const groupeCreate: Access = ({ req: { user } }) => {
  if (!user) return false
  return isSuperAdmin(user) || isPretre(user)
}

export const groupeUpdate: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user) || isPretre(user)) return true
  if (isContributeur(user)) {
    const slugs = paroissesContribSlugs(user)
    if (slugs.length === 0) return false
    return {
      'paroisse.slug': { in: slugs },
    }
  }
  return false
}

export const groupeDelete: Access = ({ req: { user } }) => {
  if (!user) return false
  return isSuperAdmin(user)
}
