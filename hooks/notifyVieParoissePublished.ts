/**
 * Hook afterChange sur la collection VieParoisse.
 * Appelle sendVieParoisseNotification quand statut passe à 'published'.
 * L'implémentation réelle du push/email est dans Epic 5 (stories 5.1-5.8).
 */

import type { CollectionAfterChangeHook } from 'payload'

import { logger } from '@/lib/logger'
import { sendVieParoisseNotification } from '@/lib/notifications/notification-stub'
import type { VieParoisse } from '@/lib/notifications/pending-payload-types'

export const notifyVieParoissePublished: CollectionAfterChangeHook = ({ doc, previousDoc }) => {
  const statut = (doc as VieParoisse).statut
  const previousStatut = (previousDoc as Partial<VieParoisse>).statut

  if (statut === 'published' && previousStatut !== 'published') {
    // Fire-and-forget : void évite no-floating-promises ESLint
    void sendVieParoisseNotification(doc as VieParoisse).catch((err: unknown) => {
      logger.error({ err }, '[STUB] sendVieParoisseNotification inattendu')
    })
  }
}
