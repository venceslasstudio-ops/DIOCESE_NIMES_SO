import type { CollectionBeforeChangeHook } from 'payload'
import { checkBadwords } from '../lib/moderation/badword-filter'
import { logger } from '../lib/logger'

// Extraction récursive de texte depuis un objet Lexical (AST)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractTextFromLexical(node: any): string {
  if (!node) return ''
  if (typeof node === 'string') return node
  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  if (node.text) return node.text as string

  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  if (node.children && Array.isArray(node.children)) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    return (node.children as unknown[]).map(extractTextFromLexical).join('')
  }

  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  if (node.root) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    return extractTextFromLexical(node.root)
  }

  return ''
}

export const checkBadwordsAnnonce: CollectionBeforeChangeHook = async ({ data, req }) => {
  // Always fetch fresh from global to check 'actif' flag (bypassing cache if needed or utilizing local API)
  const global = await req.payload.findGlobal({ slug: 'bad-word-list' })
  if (global.actif === false) {
    return data
  }

  const badwordsList = ((global.mots ?? []) as { mot?: string }[])
    .map((item) => item.mot)
    .filter((m): m is string => Boolean(m))

  if (badwordsList.length === 0) {
    return data
  }

  // extract the text payload
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const titre = data.titre ?? ''
  const contenuText: string =
    typeof data.contenu === 'string' ? data.contenu : extractTextFromLexical(data.contenu)

  const textToCheck = `${String(titre)} ${contenuText}`

  // La protection ReDoS va jeter une erreur si c'est > 5000 chars.
  // Pour une annonce admin, on peut soit bloquer la sauvegarde, soit tronquer juste pour le test sans corrompre le save.
  // Comme c'est un hook BeforeChange, une erreur annulera la sauvegarde, ce qui est sécurisé.
  let hasBadword = false
  let matches: string[] = []

  try {
    const result = checkBadwords(textToCheck, badwordsList)
    hasBadword = result.hasBadword
    matches = result.matches
  } catch {
    // Si le texte est > 5000 chars, on refuse silencieusement de publier et on force en review pour vérification humaine
    hasBadword = true
    matches = ['[Texte trop long - vérification manuelle requise]']
  }

  if (hasBadword) {
    data.statut = 'review'

    // Ajout note interne sans écraser ce qu'il y avait, avec les vrais mots (Fix UX)
    const matchesStr = matches.join(', ')
    const newNote = `[Auto-Modération] Contenu flaggé automatiquement. Mots détectés : ${matchesStr}`
    if (data.commentaireModeration) {
      data.commentaireModeration = `${String(data.commentaireModeration)}\n\n${newNote}`
    } else {
      data.commentaireModeration = newNote
    }

    // Logger info (sans exposer les matches dans les logs centraux pour éviter d'imprimer des badwords)
    logger.info(
      {
        type: 'annonce',
        targetId: data.id ?? 'new',
        matchCount: matches.length,
      },
      'Contenu auto-flaggé (annonce)',
    )
  }

  return data
}
