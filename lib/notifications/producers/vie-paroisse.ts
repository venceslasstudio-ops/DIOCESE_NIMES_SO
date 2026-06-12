import type { VieParoisse } from '@/payload-types'
import type { DispatchEvent, NotificationIntent, WithNotifDispatch } from '../dispatcher-types'

const TYPE_LABELS: Record<VieParoisse['type'], string> = {
  deces: 'Décès',
  mariage: 'Mariage',
  bapteme: 'Baptême',
}

export function detect(event: DispatchEvent): NotificationIntent | null {
  if (event.collection !== 'vie-paroisse') return null

  const doc = event.doc as VieParoisse & WithNotifDispatch
  const prev = event.previousDoc as (VieParoisse & WithNotifDispatch) | undefined

  // Transition vers published : update draft→published OU création directe
  // en published (prêtre/super-admin).
  if (doc.statut !== 'published') return null
  if (event.operation === 'update' && prev?.statut === 'published') return null
  if (doc.notifDispatchedAt) return null

  const paroisseSlug =
    typeof doc.paroisse === 'object'
      ? (doc.paroisse as { slug: string }).slug
      : String(doc.paroisse)

  const typeLabel = TYPE_LABELS[doc.type]
  // RGPD : n'afficher que le prénom + initiale si consentementPublication=false
  const parts = doc.nomPrincipal.split(' ')
  const firstName = parts[0] ?? ''
  const lastInitial = parts.slice(1).join(' ').charAt(0)
  const nom =
    doc.consentementPublication === false
      ? `${firstName} ${lastInitial}`.trim() + '.'
      : doc.nomPrincipal

  return {
    type: 'vie-paroisse',
    title: 'Vie de paroisse',
    body: `${typeLabel} — ${nom}`,
    url: `/vie-paroisse`,
    paroisseSlug,
    channels: { push: true, inApp: true, emailDigest: false },
    targets: {
      kind: 'paroisse-followers',
      paroisseSlugs: [paroisseSlug],
      notifPrefKey: 'vieParoisse',
    },
    groupKey: `vieparoisse-${paroisseSlug}`,
    meta: { vieParoisseId: doc.id, paroisseSlug, type: doc.type },
  }
}
