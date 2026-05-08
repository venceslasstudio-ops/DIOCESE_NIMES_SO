import { APIError } from 'payload'
import type { CollectionBeforeChangeHook } from 'payload'

import { isContributeur } from '../lib/payload/access'

interface UserWithContrib {
  paroissesContrib?: (number | string | { id?: number | string })[]
}

function getContribIds(user: UserWithContrib): string[] {
  return (user.paroissesContrib ?? []).map((p) => {
    if (typeof p === 'object') {
      const id = p.id
      return typeof id === 'number' || typeof id === 'string' ? String(id) : ''
    }
    return String(p)
  })
}

export const validateParoisseContrib: CollectionBeforeChangeHook = ({ data, req }) => {
  const user = req.user
  if (!user || !isContributeur(user)) return data

  const paroisseId = data.paroisse as string | number | null | undefined
  if (!paroisseId) return data

  const contribIds = getContribIds(user as unknown as UserWithContrib)

  if (!contribIds.includes(String(paroisseId))) {
    throw new APIError('Un contributeur ne peut publier que dans ses paroisses assignées.', 403)
  }

  return data
}
