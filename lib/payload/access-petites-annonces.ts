import type { Access, Where } from 'payload'

import {
  isContributeur,
  isModerateur,
  isPretre,
  isSuperAdmin,
  isVerifie,
} from './access'

export const petiteAnnonceRead: Access = ({ req: { user } }) => {
  if (!user) {
    const result: Where = {
      and: [
        { statut: { equals: 'publiee' } },
        { dateExpiration: { greater_than_equal: new Date().toISOString() } },
      ],
    }
    return result
  }
  if (isSuperAdmin(user) || isPretre(user) || isModerateur(user)) {
    return true
  }
  const result: Where = {
    or: [
      {
        and: [
          { statut: { equals: 'publiee' } },
          { dateExpiration: { greater_than_equal: new Date().toISOString() } },
        ],
      },
      { auteur: { equals: user.id } },
    ],
  }
  return result
}

export const petiteAnnonceCreate: Access = ({ req: { user } }) => {
  if (!user) return false
  return isVerifie(user) || isContributeur(user) || isModerateur(user)
}

export const petiteAnnonceUpdate: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user) || isPretre(user) || isModerateur(user)) return true

  // Auteur peut modifier ses propres annonces (champs restreints cote client/hook)
  const result: Where = {
    and: [{ auteur: { equals: user.id } }],
  }
  return result
}

export const petiteAnnonceDelete: Access = ({ req: { user } }) => {
  if (!user) return false
  // Seuls super-admin peuvent supprimer physiquement
  return isSuperAdmin(user)
}
