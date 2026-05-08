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

  const contribIds = getContribIds(user as unknown as UserWithContrib)

  if (data.paroisse) {
    const paroisseId = data.paroisse as string | number
    if (!contribIds.includes(String(paroisseId))) {
      throw new APIError('Un contributeur ne peut publier que dans ses paroisses assignées.', 403)
    }
  }

  if (data.paroisses && Array.isArray(data.paroisses)) {
    for (const p of data.paroisses) {
      const pId =
        typeof p === 'object' && p !== null && 'id' in p
          ? (p as { id: string | number }).id
          : (p as string | number)
      if (!contribIds.includes(String(pId))) {
        throw new APIError('Un contributeur ne peut publier que dans ses paroisses assignées.', 403)
      }
    }
  }

  return data
}
