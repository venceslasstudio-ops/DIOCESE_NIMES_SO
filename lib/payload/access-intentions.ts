import type { Access, Where } from 'payload'

import { isModerateur, isPretre, isSuperAdmin } from './access'

export const intentionRead: Access = ({ req: { user } }) => {
  // Les admins peuvent tout lire
  if (user && (isSuperAdmin(user) || isPretre(user) || isModerateur(user))) {
    return true
  }

  // Le public (et autres utilisateurs) ne peut lire que ce qui est approuvé
  const result: Where = { statut: { equals: 'approved' } }
  return result
}

export const intentionCreate: Access = () => {
  // Le public peut créer une intention
  return true
}

export const intentionUpdate: Access = ({ req: { user } }) => {
  if (!user) return false
  return isSuperAdmin(user) || isPretre(user) || isModerateur(user)
}

export const intentionDelete: Access = ({ req: { user } }) => {
  if (!user) return false
  return isSuperAdmin(user) || isPretre(user) || isModerateur(user)
}
