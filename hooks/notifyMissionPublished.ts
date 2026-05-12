import type { CollectionAfterChangeHook } from 'payload'
import { logger } from '@/lib/logger'
import type { Mission } from '@/payload-types'

export const notifyMissionPublished: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  // Anti-boucle : posé par le dispatcher après dispatch réussi
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (req?.context?.skipNotificationHook) return

  const mission = doc as Mission

  // Détecter la première ouverture (statut → 'ouverte' depuis un autre statut)
  const isPremierePublication =
    operation === 'update' &&
    mission.statut === 'ouverte' &&
    !mission.notifPushEnvoyee &&
    (previousDoc as Mission | undefined)?.statut !== 'ouverte'

  if (!isPremierePublication) return

  void import('@/lib/notifications/dispatcher')
    .then(({ dispatch }) =>
      dispatch(req.payload, {
        collection: 'missions',
        operation: 'update',
        doc,
        previousDoc,
      }),
    )
    .catch((err: unknown) => {
      logger.error({ err, missionId: mission.id }, 'Erreur dispatch mission notification')
    })
}
