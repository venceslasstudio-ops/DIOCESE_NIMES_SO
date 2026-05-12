import type { CollectionAfterChangeHook } from 'payload'

import { logger } from '@/lib/logger'

export const notifyVieParoissePublished: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req,
}) => {
  // Anti-boucle
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (req?.context?.skipNotificationHook) return

  const statut = (doc as Record<string, unknown>).statut
  const previousStatut = (previousDoc as Record<string, unknown>).statut

  if (statut === 'published' && previousStatut !== 'published') {
    void import('@/lib/notifications/dispatcher')
      .then(({ dispatch }) =>
        dispatch(req.payload, {
          collection: 'vie-paroisse',
          operation: 'update',
          doc,
          previousDoc,
        }),
      )
      .catch((err: unknown) => {
        logger.error({ err }, 'Erreur dispatch vie-paroisse notification')
      })
  }
}
