import type { CollectionAfterChangeHook } from 'payload'
import { logger } from '../lib/logger'
import { dispatch } from '../lib/notifications/dispatcher'

export const notifyIntentionWorkflow: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  // Anti-boucle
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (req?.context?.skipNotificationHook) return

  if (operation !== 'update') return

  if (previousDoc) {
    const fromStatus = (previousDoc as Record<string, unknown>).statut
    const toStatus = (doc as Record<string, unknown>).statut

    if (fromStatus !== toStatus && toStatus === 'approved') {
      // Dispatcher gère l'intent (no-op si collection sans paroisse)
      void dispatch(req.payload, {
        collection: 'intentions-priere',
        operation: 'update',
        doc,
        previousDoc,
      }).catch((err: unknown) => {
        logger.error({ err }, 'Erreur dispatch intention notification')
      })
    }
  }
}
