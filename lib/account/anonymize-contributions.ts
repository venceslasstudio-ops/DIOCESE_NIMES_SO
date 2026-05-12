import type { Payload } from 'payload'

import { getLogger } from '../logger'

/**
 * Anonymise les contributions publiques d'un user :
 * - Annonces publiées : auteur reste lié mais nom devient "Utilisateur supprimé"
 *   (on ne touche pas la relation auteur car l'utilisateur anonymisé existe toujours).
 * - Commentaires : contenu conservé, auteur masqué via lookup utilisateur.
 * - Intentions de prière : pas de lien user direct — skip (anonymat par défaut).
 * - Réactions : conservées (count seulement).
 */
export function anonymizeContributions(
  payload: Payload,
  userId: string | number,
  _supabaseUid?: string | null,
): void {
  const logger = getLogger({ requestId: 'anonymize-contrib', userId: String(userId) })

  // Annonces publiées — on ne touche pas le champ auteur (relation vers user anonymisé)
  // car l'historique communautaire doit rester cohérent.
  // Payload affichera "Utilisateur supprimé" depuis le doc utilisateur.
  logger.info('account.anonymize.contributions.annonces.skip')

  // Commentaires Supabase — on ne peut pas anonymiser depuis Payload
  // (table Supabase, pas de collection Payload).
  // NOTE : l'application affiche les commentaires avec un lookup utilisateur.
  // Si l'utilisateur est anonymisé, le nom affiché sera "Utilisateur supprimé"
  // grâce à la vue public_profiles qui pointe vers utilisateurs.nom.
  logger.info('account.anonymize.contributions.commentaires.supabase')

  // Intentions de prière : pas de lien user direct dans le schéma.
  // On ne peut donc pas les rattacher à un user spécifique.
  logger.info('account.anonymize.contributions.intentions.skip')

  logger.info('account.anonymize.contributions.done')
}
