import type { Payload } from 'payload'

import { getLogger } from '../logger'

/**
 * Anonymise un compte utilisateur (RGPD article 17 — droit à l'oubli).
 * Préserve l'historique communautaire en anonymisant les contributions.
 *
 * @returns l'utilisateur anonymisé
 * @throws si l'utilisateur est déjà archivé (idempotence)
 * @throws si l'utilisateur est super-admin
 */
export async function anonymizeUser(
  payload: Payload,
  userId: string | number,
): Promise<Record<string, unknown>> {
  const logger = getLogger({ requestId: 'anonymize', userId: String(userId) })
  logger.info('account.anonymize.start')

  // Vérification préalable (idempotence + super-admin)
  const existing = (await payload.findByID({
    collection: 'utilisateurs',
    id: userId,
    depth: 0,
    overrideAccess: true,
  })) as unknown as Record<string, unknown> | undefined

  if (!existing) {
    throw new Error(`Utilisateur ${String(userId)} introuvable.`)
  }

  if (existing.archived === true) {
    logger.info({ userId }, 'account.anonymize.already-archived')
    return existing
  }

  if (existing.role === 'super-admin') {
    throw new Error('Un super-admin ne peut pas être anonymisé automatiquement.')
  }

  const randomSuffix = Math.random().toString(36).slice(2, 8)
  const deletedEmail = `deleted-${String(userId)}-${randomSuffix}@deleted.local`

  const updated = (await payload.update({
    collection: 'utilisateurs',
    id: userId,
    data: {
      nom: 'Utilisateur supprimé',
      email: deletedEmail,
      photoUrl: null,
      photoSaintSlug: null,
      bio: null,
      champsCustom: null,
      paroisse: null,
      paroissesContrib: [],
      pushSubscription: null,
      notifPrefs: null,
      privacyPrefs: null,
      appearancePrefs: null,
      emailDigestOptIn: false,
      verifie: false,
      archived: true,
      archivedAt: new Date().toISOString(),
      // acceptedCguVersion et acceptedConfidentialiteVersion conservés (preuve consentement)
    },
    overrideAccess: true,
  })) as unknown as Record<string, unknown>

  logger.info({ userId, deletedEmail }, 'account.anonymize.done')
  return updated
}
