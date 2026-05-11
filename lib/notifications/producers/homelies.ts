import type { Homelie } from '@/payload-types'
import type { DispatchEvent, NotificationIntent, WithNotifDispatch } from '../dispatcher-types'

export function detect(event: DispatchEvent): NotificationIntent | null {
  if (event.collection !== 'homelies') return null
  // Homélie : notification à la création (pas de statut)
  if (event.operation !== 'create') return null

  const doc = event.doc as Homelie & WithNotifDispatch
  if (doc.notifDispatchedAt) return null

  const paroisseSlug =
    typeof doc.paroisse === 'object' && doc.paroisse !== null
      ? (doc.paroisse as { slug: string }).slug
      : String(doc.paroisse)

  return {
    type: 'homelie',
    title: '🎙️ Nouvelle homélie',
    body: doc.titre,
    url: `/prier/homelies/${doc.slug ?? ''}`,
    paroisseSlug,
    channels: { push: true, inApp: true, emailDigest: true },
    targets: {
      kind: 'paroisse-followers',
      paroisseSlugs: [paroisseSlug],
      notifPrefKey: 'homelies',
    },
    groupKey: `homelie-${paroisseSlug}`,
    meta: { homelieId: doc.id, paroisseSlug },
  }
}
