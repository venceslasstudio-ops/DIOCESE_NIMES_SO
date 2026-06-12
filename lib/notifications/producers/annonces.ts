import type { Annonce } from '@/payload-types'
import type { DispatchEvent, NotificationIntent, WithNotifDispatch } from '../dispatcher-types'

export function detect(event: DispatchEvent): NotificationIntent | null {
  if (event.collection !== 'annonces') return null

  const doc = event.doc as Annonce & WithNotifDispatch
  const prev = event.previousDoc as (Annonce & WithNotifDispatch) | undefined

  // Transition vers published : update draft/review→published OU création
  // directe en published (prêtre/super-admin).
  if (doc.statut !== 'published') return null
  if (event.operation === 'update' && prev?.statut === 'published') return null
  if (doc.notifDispatchedAt) return null

  const paroisseSlug =
    typeof doc.paroisse === 'object'
      ? (doc.paroisse as { slug: string }).slug
      : String(doc.paroisse)

  return {
    type: 'annonce',
    title: '📢 Nouvelle annonce',
    body: doc.titre,
    url: `/communaute/annonces/${doc.slug ?? ''}`,
    paroisseSlug,
    channels: { push: true, inApp: true, emailDigest: true },
    targets: {
      kind: 'paroisse-followers',
      paroisseSlugs: [paroisseSlug],
      notifPrefKey: 'annonces',
    },
    groupKey: `annonce-${paroisseSlug}`,
    meta: { annonceId: doc.id, paroisseSlug },
  }
}
