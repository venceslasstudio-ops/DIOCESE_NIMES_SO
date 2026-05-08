import { APIError } from 'payload'
import type { CollectionBeforeValidateHook } from 'payload'

// Strip HTML tags and control characters, normalize NFC
function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, '').replace(/[\x00-\x1f\x7f]/g, '')
}

export const sanitizeTitre: CollectionBeforeValidateHook = ({ data }) => {
  if (!data) return data

  const titre = data.titre as string | undefined
  if (!titre) return data

  const sanitized = stripHtml(titre).normalize('NFC').trim()

  if (sanitized.length === 0) {
    throw new APIError('Le titre ne peut pas être vide après nettoyage.', 400)
  }

  return { ...data, titre: sanitized }
}
