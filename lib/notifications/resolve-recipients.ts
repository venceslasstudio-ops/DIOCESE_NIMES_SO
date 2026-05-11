import 'server-only'

import type { BasePayload, Where } from 'payload'

import { logger } from '@/lib/logger'
import type { NotificationType } from './notif-prefs-schema'
import { safeMigratePrefs } from './migrate-prefs'
import { isInQuietHours } from './should-notify'

export interface RecipientUser {
  id: number
  pushSubscription: { endpoint: string; keys: { p256dh: string; auth: string } } | null
  notifPrefs: Record<string, unknown> | null
  paroisse: { slug: string } | number | null
  emailDigestOptIn?: boolean | null
  locale?: string | null
}

export interface ResolveTargets {
  userIds?: number[]
  paroisseSlugs?: string[]
  /** @deprecated utilisez `notifType` (story 5.4) */
  notifPref?: string
  notifType?: NotificationType
  respectQuietHours?: boolean
  /** Si true, inclut les utilisateurs sans abonnement push (pour in-app + digest) */
  includeUsersWithoutPush?: boolean
}

export class RecipientLimitExceeded extends Error {
  constructor(limit: number) {
    super(`Nombre de destinataires excède la limite autorisée (${String(limit)})`)
    this.name = 'RecipientLimitExceeded'
  }
}

const RECIPIENT_LIMIT = 5_000

/** Map legacy v1 notifPref keys → v2 NotificationType */
function legacyPrefToType(pref: string): NotificationType | undefined {
  const map: Record<string, NotificationType> = {
    benevolat: 'missions',
    communaute: 'vieParoisse',
    annonces: 'annonces',
    homelies: 'homelies',
    evenements: 'evenements',
  }
  return map[pref]
}

export async function resolveRecipients(
  payload: BasePayload,
  targets: ResolveTargets,
): Promise<RecipientUser[]> {
  const where: Where = {
    and: [{ archived: { equals: false } }],
  }

  // Si userIds explicites → on ignore les filtres par paroisse
  if (targets.userIds && targets.userIds.length > 0) {
    const existingAnd = Array.isArray(where.and) ? where.and : []
    where.and = [...existingAnd, { id: { in: targets.userIds } }]
  } else if (targets.paroisseSlugs && targets.paroisseSlugs.length > 0) {
    // Résoudre les slugs en IDs : Payload ne supporte pas paroissesContrib.slug
    // sur un champ relationship hasMany dans le where.
    const { docs: paroisseDocs } = await payload.find({
      collection: 'paroisses',
      where: { slug: { in: targets.paroisseSlugs } },
      limit: targets.paroisseSlugs.length,
      select: {},
      depth: 0,
    })
    const paroisseIds = paroisseDocs.map((p) => p.id)
    if (paroisseIds.length === 0) {
      return []
    }
    const paroisseConditions: Where[] = [
      { paroisse: { in: paroisseIds } },
      { paroissesContrib: { in: paroisseIds } },
    ]
    const existingAnd = Array.isArray(where.and) ? where.and : []
    where.and = [...existingAnd, { or: paroisseConditions }]
  }

  const { docs } = await payload.find({
    collection: 'utilisateurs',
    where,
    limit: RECIPIENT_LIMIT + 1,
    select: {
      pushSubscription: true,
      notifPrefs: true,
      paroisse: true,
      emailDigestOptIn: true,
    },
    depth: 0,
  })

  if (docs.length > RECIPIENT_LIMIT) {
    throw new RecipientLimitExceeded(RECIPIENT_LIMIT)
  }

  const now = new Date()
  const respectQuietHours = targets.respectQuietHours !== false
  const includeWithoutPush = targets.includeUsersWithoutPush === true

  const notifType: NotificationType | undefined =
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    targets.notifType ?? (targets.notifPref ? legacyPrefToType(targets.notifPref) : undefined)

  const filtered = docs.filter((doc) => {
    const sub = doc.pushSubscription
    if (!includeWithoutPush && (!sub || typeof sub !== 'object' || !('endpoint' in sub))) {
      return false
    }

    const paroisseSlug =
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      doc.paroisse && typeof doc.paroisse === 'object' && doc.paroisse !== null
        ? ((doc.paroisse as unknown as Record<string, unknown>).slug as string | undefined)
        : undefined

    // Migrate prefs v1 → v2 on the fly
    const prefs = safeMigratePrefs(doc.notifPrefs, doc.id, paroisseSlug)

    if (notifType && !includeWithoutPush) {
      // Quand includeUsersWithoutPush=true (appel depuis le dispatcher),
      // ne pas filtrer par typePref.push — le dispatcher gère le filtrage
      // canal par canal via shouldNotify. Filtrer ici exclurait les users
      // avec push=false mais inApp=true.
      const typePref = prefs.byType[notifType]
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!typePref?.push) {
        return false
      }
    }

    // Paroisse filter
    if (targets.paroisseSlugs && targets.paroisseSlugs.length > 0) {
      for (const slug of targets.paroisseSlugs) {
        if (prefs.byParoisse[slug]?.enabled === false) {
          return false
        }
      }
    }

    // Quiet hours filter
    if (respectQuietHours && prefs.quietHours.enabled) {
      if (isInQuietHours(now, prefs.quietHours.start, prefs.quietHours.end, prefs.quietHours.tz)) {
        return false
      }
    }

    // Legacy notifPref backward-compat (v1 flat keys)
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    if (targets.notifPref && !notifType) {
      const legacy = doc.notifPrefs as Record<string, unknown> | null | undefined
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      if (legacy?.[targets.notifPref] !== true) {
        return false
      }
    }

    return true
  })

  logger.info(
    {
      op: 'push.resolveRecipients',
      totalQueried: docs.length,
      filteredCount: filtered.length,
      targets,
    },
    'resolveRecipients: destinataires filtrés',
  )

  return filtered.map((doc) => ({
    id: doc.id,
    pushSubscription: doc.pushSubscription as {
      endpoint: string
      keys: { p256dh: string; auth: string }
    } | null,
    notifPrefs: (doc.notifPrefs as Record<string, unknown> | null) ?? null,
    paroisse: doc.paroisse ?? null,
    emailDigestOptIn: (doc as Record<string, unknown>).emailDigestOptIn as
      | boolean
      | null
      | undefined,
    locale: undefined,
  }))
}
