import type { CollectionAfterChangeHook } from 'payload'
import { logger } from '../lib/logger'

export const notifyIntentionWorkflow: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  operation,
}) => {
  if (operation === 'create') {
    // Already logged during creation? Not specified. We just need to log transitions.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return doc
  }

  if (previousDoc) {
    const fromStatus = (previousDoc as Record<string, unknown>).statut
    const toStatus = (doc as Record<string, unknown>).statut

    if (fromStatus !== toStatus) {
      if (toStatus === 'approved') {
        logger.info(
          {
            type: 'intention_priere',
            targetId: (doc as Record<string, unknown>).id,
            action: 'intention_approved',
          },
          'Intention de prière approuvée',
        )
      } else if (toStatus === 'rejected') {
        logger.info(
          {
            type: 'intention_priere',
            targetId: (doc as Record<string, unknown>).id,
            action: 'intention_rejected',
          },
          'Intention de prière rejetée',
        )
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  return doc
}
