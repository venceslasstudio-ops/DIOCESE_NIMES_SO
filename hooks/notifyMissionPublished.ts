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

  // Publication = création directe en 'ouverte' (statut par défaut — il n'y a
  // pas de workflow draft sur les missions) OU transition vers 'ouverte'
  // depuis un autre statut. Jamais sur un simple update sans transition.
  const isPublication =
    mission.statut === 'ouverte' &&
    !mission.notifPushEnvoyee &&
    (operation === 'create' || (previousDoc as Mission | undefined)?.statut !== 'ouverte')

  if (!isPublication) return

  void import('@/lib/notifications/dispatcher')
    .then(({ dispatch }) =>
      dispatch(req.payload, {
        collection: 'missions',
        operation,
        doc,
        previousDoc,
      }),
    )
    .catch((err: unknown) => {
      logger.error({ err, missionId: mission.id }, 'Erreur dispatch mission notification')
    })
}
