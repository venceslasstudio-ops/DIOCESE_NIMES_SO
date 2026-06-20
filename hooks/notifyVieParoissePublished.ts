import type { CollectionAfterChangeHook } from 'payload'

import { logger } from '@/lib/logger'

export const notifyVieParoissePublished: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  // Anti-boucle
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (req?.context?.skipNotificationHook) return

  const statut = (doc as Record<string, unknown>).statut
  const previousStatut = (previousDoc as Record<string, unknown> | undefined)?.statut

  // Transition vers published : update draft→published OU création directe
  // en published (prêtre/super-admin). previousDoc vaut {} sur create.
  if (statut === 'published' && previousStatut !== 'published') {
    void import('@/lib/notifications/dispatcher')
      .then(({ dispatch }) =>
        dispatch(req.payload, {
          collection: 'vie-paroisse',
          operation,
          doc,
          previousDoc,
        }),
      )
      .catch((err: unknown) => {
        logger.error({ err }, 'Erreur dispatch vie-paroisse notification')
      })
  }
}
