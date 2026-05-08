/**
 * Hook afterChange sur la collection Annonces.
 * Gère les notifications au changement de statut du workflow éditorial.
 * L'implémentation complète (emails modérateurs, emails refus) est dans story 2.3.
 * Ce fichier expose uniquement le branchement stub notification push/email (story 2.12, AC-4).
 */

import type { CollectionAfterChangeHook } from 'payload'

import { logger } from '@/lib/logger'
import { sendAnnonceNotification } from '@/lib/notifications/notification-stub'
import type { Annonce } from '@/lib/notifications/pending-payload-types'

// TODO story 2.3: ajouter email modérateurs (statut → review) + email refus (statut → draft)
export const notifyModerationWorkflow: CollectionAfterChangeHook = ({ doc, previousDoc }) => {
  const statut = (doc as Annonce).statut
  const previousStatut = (previousDoc as Partial<Annonce>).statut

  if (statut === 'published' && previousStatut !== 'published') {
    // Fire-and-forget : void évite no-floating-promises ESLint
    void sendAnnonceNotification(doc as Annonce).catch((err: unknown) => {
      logger.error({ err }, '[STUB] sendAnnonceNotification inattendu')
    })
  }
}
