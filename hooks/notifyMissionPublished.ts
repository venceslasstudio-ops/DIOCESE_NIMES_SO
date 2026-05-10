import type { CollectionAfterChangeHook } from 'payload'
import { logger } from '@/lib/logger'
import { pushMissionNotification } from '@/lib/notifications/push-missions'
import { enqueueNotification } from '@/lib/notifications/notification-queue'
import type { Mission } from '@/payload-types'

const PAROISSE_NOMS: Record<string, string> = {
  bethleem: 'Bethléem',
  'notre-dame-des-enfants': 'Notre-Dame des Enfants',
  caissargues: 'Caissargues',
  'saint-pierre': 'Saint-Pierre',
  'saint-cesaire': 'Saint-Césaire',
}

export const notifyMissionPublished: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  // Anti-boucle : si cet update a été déclenché par notre propre hook, sortir
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (req.context?.skipNotificationHook) return

  const mission = doc as Mission

  // Détecter la première publication :
  // - statut passe à 'ouverte' depuis un autre statut
  // - notifPushEnvoyee est encore false (idempotence via champ Payload)
  const isPremierePublication =
    mission.statut === 'ouverte' &&
    !mission.notifPushEnvoyee &&
    operation === 'update' &&
    (previousDoc as Mission | undefined)?.statut !== 'ouverte'

  if (!isPremierePublication) return

  const paroisseSlug =
    mission.paroisse && typeof mission.paroisse === 'object'
      ? mission.paroisse.slug
      : String(mission.paroisse)
  const paroisseNom = PAROISSE_NOMS[paroisseSlug] ?? 'votre paroisse'

  void Promise.resolve()
    .then(async () => {
      // Marquer comme envoyé AVANT l'envoi (idempotence)
      // req.context.skipNotificationHook empêche le hook de se re-déclencher
      await req.payload.update({
        collection: 'missions',
        id: mission.id,
        data: { notifPushEnvoyee: true },
        context: { skipNotificationHook: true },
      })
      await enqueueNotification({
        type: 'mission_nouvelle',
        title: '\u{1F932} Nouvelle mission de bénévolat',
        body: `${mission.titre} \u2014 ${paroisseNom}`,
        url: `/communaute/benevolat/${mission.slug ?? ''}`,
        data: { missionId: mission.id, categorie: mission.categoriemission },
        targetParoisseId: mission.paroisse,
        targetNotifPref: 'benevolat',
      })
      await pushMissionNotification(mission, req.payload)
    })
    .catch((err: unknown) => {
      logger.error({ err, missionId: mission.id }, 'afterChange mission push failed')
    })
}
