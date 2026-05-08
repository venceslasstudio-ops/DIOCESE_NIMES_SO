import type { CollectionAfterChangeHook } from 'payload'
import { logger } from '../lib/logger'

export const notifyIntentionWorkflow: CollectionAfterChangeHook = async ({ doc, previousDoc, operation }) => {
  if (operation === 'create') {
    // Already logged during creation? Not specified. We just need to log transitions.
    return doc
  }

  if (operation === 'update' && previousDoc) {
    const fromStatus = previousDoc.statut
    const toStatus = doc.statut

    if (fromStatus !== toStatus) {
      if (toStatus === 'approved') {
        logger.info({
          type: 'intention_priere',
          targetId: doc.id,
          action: 'intention_approved'
        }, 'Intention de prière approuvée')
      } else if (toStatus === 'rejected') {
        logger.info({
          type: 'intention_priere',
          targetId: doc.id,
          action: 'intention_rejected'
        }, 'Intention de prière rejetée')
      }
    }
  }

  return doc
}
