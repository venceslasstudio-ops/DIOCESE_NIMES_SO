import type { CollectionBeforeValidateHook } from 'payload'
import { checkBadwords } from '../lib/moderation/badword-filter'
import { logger } from '../lib/logger'

export const checkBadwordsIntention: CollectionBeforeValidateHook = async ({ data, req }) => {
  // Toujours récupérer depuis le global pour avoir l'état le plus récent
  const global = await req.payload.findGlobal({ slug: 'bad-word-list' })
  if (global.actif === false || !data) {
    return data
  }

  const badwordsList = (global.mots ?? [])
    .map((item: unknown) => {
      if (item && typeof item === 'object' && 'mot' in item) {
        return String(item.mot)
      }
      return ''
    })
    .filter(Boolean)

  if (badwordsList.length === 0) {
    return data
  }

  // Extract text payload
  const textToCheck = typeof data.texte === 'string' ? data.texte : ''

  let hasBadword = false
  let matches: string[] = []

  try {
    const result = checkBadwords(textToCheck, badwordsList)
    hasBadword = result.hasBadword
    matches = result.matches
  } catch (_error) {
    hasBadword = true
    matches = ['[Texte trop long - vérification manuelle requise]']
  }

  if (hasBadword) {
    data.flaggedForModeration = true
    data.statut = 'pending' // Forcer en attente si jamais

    // Logger info (sans exposer les matches dans les logs centraux)
    logger.info(
      {
        type: 'intention_priere',
        matchCount: matches.length,
      },
      'Intention de prière auto-flaggée',
    )
  }

  return data
}
