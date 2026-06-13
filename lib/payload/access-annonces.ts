import type { Access, Where } from 'payload'

import { isContributeur, isModerateur, isPretre, isSuperAdmin, isVerifie } from './access'

export const annonceRead: Access = ({ req: { user } }) => {
  if (!user) {
    const result: Where = { statut: { equals: 'published' } }
    return result
  }
  if (isSuperAdmin(user) || isPretre(user) || isModerateur(user)) {
    return true
  }
  const result: Where = {
    or: [{ statut: { equals: 'published' } }, { auteur: { equals: user.id } }],
  }
  return result
}

export const annonceCreate: Access = ({ req: { user } }) => {
  if (!user) return false
  return isVerifie(user) || isContributeur(user)
}

export const annonceUpdate: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user) || isPretre(user) || isModerateur(user)) return true

  const date24hAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  // `published` inclus : l'auteur peut corriger son annonce publiée — la
  // transition autorisée est alors published → review (validateStatutTransition).
  const result: Where = {
    and: [
      { auteur: { equals: user.id } },
      { statut: { in: ['draft', 'review', 'published'] } },
      { createdAt: { greater_than: date24hAgo } },
    ],
  }
  return result
}

export const annonceDelete: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user) || isPretre(user) || isModerateur(user)) return true
  const result: Where = {
    and: [{ auteur: { equals: user.id } }, { statut: { equals: 'draft' } }],
  }
  return result
}
