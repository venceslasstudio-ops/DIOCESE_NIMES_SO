import type { Utilisateur } from '@/payload-types'
import { safeMigratePrefs } from './migrate-prefs'
import type { NotificationType } from './notif-prefs-schema'

export interface ShouldNotifyCtx {
  type: NotificationType
  channel: 'push' | 'email' | 'inApp'
  paroisseSlug?: string
  at: Date
}

/**
 * Détermine si une notification doit être envoyée à un utilisateur
 * selon ses préférences granulaires.
 *
 * Ordre des vérifications (court-circuit) :
 * 1. archived → false
 * 2. byType[type][channel] === false → false
 * 3. paroisseSlug fourni && byParoisse[paroisseSlug]?.enabled === false → false
 * 4. channel === 'push' && quietHours.enabled && heure dans quiet → false
 * 5. Sinon → true
 */
export function shouldNotify(user: Utilisateur, ctx: ShouldNotifyCtx): boolean {
  if (user.archived) return false

  const prefs = safeMigratePrefs(user.notifPrefs, user.id)

  const typePref = prefs.byType[ctx.type] as
    | { push?: boolean; email?: boolean; inApp?: boolean }
    | undefined
  if (!typePref) return false
  if (!typePref[ctx.channel]) return false

  if (ctx.paroisseSlug) {
    const paroissePref = prefs.byParoisse[ctx.paroisseSlug]
    if (paroissePref?.enabled === false) return false
  }

  if (ctx.channel === 'push' && prefs.quietHours.enabled) {
    if (isInQuietHours(ctx.at, prefs.quietHours.start, prefs.quietHours.end, prefs.quietHours.tz)) {
      return false
    }
  }

  return true
}

/**
 * Vérifie si une date/heure donnée tombe dans la fenêtre de quiet hours.
 * Supporte le chevauchement minuit (ex: 22:00 → 07:00).
 */
export function isInQuietHours(now: Date, start: string, end: string, tz: string): boolean {
  const localTime = formatInTimeZone(now, tz, 'HH:mm')
  if (start <= end) {
    return localTime >= start && localTime < end
  }
  // Chevauchement minuit (ex: 22:00 → 07:00)
  return localTime >= start || localTime < end
}

/**
 * Formate une date en HH:mm dans le timezone donné.
 * Utilise Intl.DateTimeFormat (native, pas de date-fns-tz requis).
 */
function formatInTimeZone(date: Date, timeZone: string, _format: 'HH:mm'): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  })
  return formatter.format(date)
}
