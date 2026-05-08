import { APIError } from 'payload'
import type { CollectionBeforeChangeHook } from 'payload'

export const assignAuteur: CollectionBeforeChangeHook = ({ data, req, operation }) => {
  if (operation !== 'create') return data

  if (!req.user) {
    throw new APIError('Authentification requise pour créer une annonce.', 401)
  }

  if (!data.auteur) {
    return { ...data, auteur: req.user.id }
  }

  return data
}
