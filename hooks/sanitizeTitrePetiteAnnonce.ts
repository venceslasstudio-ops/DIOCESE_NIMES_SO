import { APIError } from 'payload'
import type { CollectionBeforeValidateHook } from 'payload'

function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, '').replace(/[\x00-\x1f\x7f]/g, '')
}

export const sanitizeTitrePetiteAnnonce: CollectionBeforeValidateHook = ({ data }) => {
  if (!data) return data

  const titre = data.titre as string | undefined
  if (!titre) return data

  const sanitized = stripHtml(titre).normalize('NFC').trim()

  if (sanitized.length === 0) {
    throw new APIError('Le titre ne peut pas être vide après nettoyage.', 400)
  }

  return { ...data, titre: sanitized }
}
