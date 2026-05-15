import type { Access } from 'payload'
import type { Utilisateur } from '../../payload-types'

import { isContributeur, isPretre, isSuperAdmin } from './access'

function getContribIds(user: Partial<Utilisateur>): string[] {
  return (user.paroissesContrib ?? [])
    .map((p) => {
      if (typeof p === 'object') {
        const id = (p as { id?: number | string }).id
        return typeof id === 'number' || typeof id === 'string' ? String(id) : ''
      }
      return String(p)
    })
    .filter(Boolean)
}

export const homelieRead: Access = () => true

export const homelieCreate: Access = ({ req: { user } }) => {
  if (!user) return false
  return isSuperAdmin(user) || isPretre(user) || isContributeur(user)
}

export const homelieUpdateDelete: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user) || isPretre(user)) return true

  if (isContributeur(user)) {
    const ids = getContribIds(user)
    if (ids.length === 0) return false
    return {
      paroisse: { in: ids },
    }
  }

  return false
}
