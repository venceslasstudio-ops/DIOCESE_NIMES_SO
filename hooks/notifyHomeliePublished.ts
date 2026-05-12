import type { CollectionAfterChangeHook } from 'payload'

import { logger } from '@/lib/logger'

export const notifyHomeliePublished: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  // Anti-boucle
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (req?.context?.skipNotificationHook) return

  if (operation !== 'create') return

  void import('@/lib/notifications/dispatcher')
    .then(({ dispatch }) =>
      dispatch(req.payload, {
        collection: 'homelies',
        operation: 'create',
        doc,
        previousDoc,
      }),
    )
    .catch((err: unknown) => {
      logger.error({ err }, 'Erreur dispatch homélie notification')
    })
}
