import { logger } from '@/lib/logger'
import { getDefaultNotifPrefs, notifPrefsSchema, type NotifPrefs } from './notif-prefs-schema'

/**
 * Migre les préférences de notification de la version 1 (structure plate)
 * vers la version 2 (structure structurée).
 *
 * Cette fonction est idempotente : si les données sont déjà en v2,
 * elles sont retournées telles quelles.
 *
 * Règles de migration :
 * - `annonces` → byType.annonces.push
 * - `homelies` → byType.homelies.push
 * - `evenements` → byType.evenements.push
 * - `benevolat` → byType.missions.push
 * - `communaute` → byType.vieParoisse.push
 * - intentions, commentaires, messages : pas de mapping v1 → push défauts v2
 * - email: false partout (double opt-in requis)
 * - inApp: true partout
 * - byParoisse vide (sera enrichi à la prochaine update via profil)
 */
export function migratePrefsV1toV2(legacy: unknown, paroisseSlug?: string): NotifPrefs {
  if (isV2(legacy)) {
    return legacy
  }

  const l = (legacy ?? {}) as Record<string, unknown>

  const defaults = getDefaultNotifPrefs(paroisseSlug)

  const migrated: NotifPrefs = {
    ...defaults,
    byType: {
      annonces: {
        push: l.annonces === true,
        email: false,
        inApp: true,
      },
      homelies: {
        push: l.homelies === true,
        email: false,
        inApp: true,
      },
      evenements: {
        push: l.evenements === true,
        email: false,
        inApp: true,
      },
      missions: {
        push: l.benevolat === true,
        email: false,
        inApp: true,
      },
      intentions: {
        push: false,
        email: false,
        inApp: true,
      },
      commentaires: {
        push: false,
        email: false,
        inApp: true,
      },
      messages: {
        push: true,
        email: false,
        inApp: true,
      },
      vieParoisse: {
        push: l.communaute === true,
        email: false,
        inApp: true,
      },
    },
  }

  return migrated
}

function isV2(value: unknown): value is NotifPrefs {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return v.version === 2 && typeof v.byType === 'object' && v.byType !== null
}

/**
 * Enveloppe sûre pour la migration avec logging.
 * En cas de données malformées, retourne les défauts + log warn.
 */
export function safeMigratePrefs(
  legacy: unknown,
  userId?: number | string,
  paroisseSlug?: string,
): NotifPrefs {
  try {
    const result = migratePrefsV1toV2(legacy, paroisseSlug)
    const parsed = notifPrefsSchema.safeParse(result)
    if (!parsed.success) {
      throw new Error(parsed.error.issues.map((i) => i.message).join(', '))
    }
    if (!isV2(legacy) && userId !== undefined) {
      logger.info({ userId, op: 'prefs.migrated_v1_to_v2' }, 'Préférences notif migrées v1 → v2')
    }
    return parsed.data
  } catch (err) {
    logger.warn(
      {
        userId,
        op: 'prefs.migrate_failed',
        err: err instanceof Error ? err.message : String(err),
      },
      'Migration prefs failed — fallback aux défauts',
    )
    return getDefaultNotifPrefs(paroisseSlug)
  }
}
