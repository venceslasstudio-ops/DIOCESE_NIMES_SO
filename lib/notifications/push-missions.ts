import type { BasePayload } from 'payload'
import type { Mission } from '@/payload-types'
import { sendPush } from '@/lib/push/send-push'
import { logger } from '@/lib/logger'

const PAROISSE_NOMS: Record<string, string> = {
  bethleem: 'Bethléem',
  'notre-dame-des-enfants': 'Notre-Dame des Enfants',
  caissargues: 'Caissargues',
  'saint-pierre': 'Saint-Pierre',
  'saint-cesaire': 'Saint-Césaire',
}

const BATCH_SIZE = 50

export async function pushMissionNotification(mission: Mission, payload: BasePayload) {
  const paroisseObj =
    mission.paroisse && typeof mission.paroisse === 'object'
      ? mission.paroisse
      : null
  const paroisseSlug = paroisseObj ? paroisseObj.slug : ''
  const paroisseNom = PAROISSE_NOMS[paroisseSlug] ?? 'votre paroisse'

  // Requête destinataires : paroisse match (via Payload).
  //
  // NOTE — pourquoi `notifPrefs.benevolat` n'est PAS filtré côté Payload :
  // `notifPrefs` est un champ `json` (colonne `notif_prefs jsonb` côté
  // Postgres). L'adaptateur SQL de Payload v3 ne traduit pas les chemins
  // pointés (`'notifPrefs.benevolat'`) en opérateurs `jsonb_path_query` —
  // ce type de where est silencieusement ignoré ou ne retourne aucune
  // ligne, ce qui faisait que la notification ciblait 0 utilisateur en
  // production. Idem pour `pushSubscription` (json). On filtre donc en
  // mémoire après fetch, ce qui est trivial vu le plafond de 200
  // destinataires par paroisse.
  const { docs: utilisateurs } = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [
        {
          or: [
            { 'paroisse.slug': { equals: paroisseSlug } },
            { 'paroissesContrib.slug': { in: [paroisseSlug] } },
          ],
        },
      ],
    },
    limit: 200,
    select: { pushSubscription: true, notifPrefs: true },
    depth: 0,
  })

  const withSubscription = utilisateurs.filter((u) => {
    const prefs = u.notifPrefs as { benevolat?: unknown } | null | undefined
    if (prefs?.benevolat !== true) return false
    return (
      typeof u.pushSubscription === 'object' &&
      u.pushSubscription !== null &&
      'endpoint' in u.pushSubscription
    )
  })

  logger.info(
    {
      op: 'push.mission',
      missionId: mission.id,
      paroisseSlug,
      nbDestinataires: withSubscription.length,
    },
    'push-mission: envoi démarré',
  )

  let success = 0
  let failure = 0

  for (let i = 0; i < withSubscription.length; i += BATCH_SIZE) {
    const batch = withSubscription.slice(i, i + BATCH_SIZE)
    const results = await Promise.allSettled(
      batch.map((u) =>
        sendPush(
          u.pushSubscription as { endpoint: string; keys: { p256dh: string; auth: string } },
          {
            title: '\u{1F932} Nouvelle mission de bénévolat',
            body: `${mission.titre} \u2014 ${paroisseNom}`,
            icon: '/icons/192.png',
            badge: '/icons/badge-72.png',
            vibrate: [100, 50, 100],
            data: {
              url: `/communaute/benevolat/${mission.slug ?? ''}`,
              missionId: mission.id,
              categorie: mission.categoriemission,
            },
          },
        ),
      ),
    )
    results.forEach((r) => {
      if (r.status === 'fulfilled') {
        success++
      } else {
        failure++
      }
    })
  }

  if (failure > success) {
    logger.warn(
      {
        op: 'push.mission',
        missionId: mission.id,
        paroisseSlug,
        nbSuccess: success,
        nbFailure: failure,
      },
      'push-mission: plus de failures que de succès',
    )
  }

  logger.info(
    {
      op: 'push.mission',
      missionId: mission.id,
      paroisseSlug,
      nbSuccess: success,
      nbFailure: failure,
    },
    'push-mission: envoi terminé',
  )
}
