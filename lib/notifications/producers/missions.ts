import type { Mission } from '@/payload-types'
import type { DispatchEvent, NotificationIntent, WithNotifDispatch } from '../dispatcher-types'

export function detect(event: DispatchEvent): NotificationIntent | null {
  if (event.collection !== 'missions') return null

  const doc = event.doc as Mission & WithNotifDispatch
  const prev = event.previousDoc as (Mission & WithNotifDispatch) | undefined

  // Publication = mission 'ouverte' à la création (statut par défaut, pas de
  // workflow draft sur les missions) OU transition vers 'ouverte' depuis un
  // autre statut. Pas de re-notification sur un simple update d'une mission
  // déjà ouverte.
  if (doc.statut !== 'ouverte') return null
  if (event.operation === 'update' && prev?.statut === 'ouverte') return null
  // Idempotence : notifPushEnvoyee (legacy) OU notifDispatchedAt
  if (doc.notifPushEnvoyee || doc.notifDispatchedAt) return null

  const paroisseSlug =
    typeof doc.paroisse === 'object'
      ? (doc.paroisse as { slug: string }).slug
      : String(doc.paroisse)

  return {
    type: 'mission',
    title: 'Nouvelle mission de bénévolat',
    body: doc.titre,
    url: `/communaute/benevolat/${doc.slug ?? ''}`,
    paroisseSlug,
    channels: { push: true, inApp: true, emailDigest: false },
    targets: {
      kind: 'paroisse-followers',
      paroisseSlugs: [paroisseSlug],
      notifPrefKey: 'missions',
    },
    groupKey: `mission-${paroisseSlug}`,
    meta: { missionId: doc.id, paroisseSlug },
  }
}
