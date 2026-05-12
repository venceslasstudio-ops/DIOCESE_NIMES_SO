/**
 * Minimal Europe/Paris timezone helpers sans date-fns-tz.
 * Tous les calculs d'horaires de messe passent par ici.
 */

const DAY_LONG_MAP: Record<string, number> = {
  dimanche: 0,
  lundi: 1,
  mardi: 2,
  mercredi: 3,
  jeudi: 4,
  vendredi: 5,
  samedi: 6,
}

/** Jour de la semaine en Europe/Paris (0=dimanche…6=samedi). */
export function getParisWeekday(d: Date): number {
  const fmt = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    weekday: 'long',
  })
  const dayName = fmt.format(d).toLowerCase()
  return DAY_LONG_MAP[dayName] ?? d.getUTCDay()
}

/** Décalage Europe/Paris par rapport à UTC en minutes (typ. +60 ou +120). */
export function getParisOffsetMinutes(d: Date): number {
  const paris = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  }).format(d)
  const utc = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'UTC',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  }).format(d)

  const pParts = paris.split(':').map(Number)
  const uParts = utc.split(':').map(Number)
  const pH = pParts[0] ?? 0
  const pM = pParts[1] ?? 0
  const uH = uParts[0] ?? 0
  const uM = uParts[1] ?? 0

  let diff = (pH - uH) * 60 + (pM - uM)
  if (diff < -720) diff += 1440
  if (diff > 720) diff -= 1440
  return diff
}

/** Retourne les composantes {year,month,day,hour,minute} de `d` en Europe/Paris. */
export function getParisComponents(d: Date): {
  year: number
  month: number
  day: number
  hour: number
  minute: number
} {
  const fmt = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const parts = fmt.formatToParts(d)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0')
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
  }
}

/**
 * Construit un objet Date UTC qui correspond à `year-month-day hour:minute`
 * dans le fuseau Europe/Paris.
 */
export function makeParisDate(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date {
  // Première approximation : créer une date UTC avec les mêmes valeurs numériques
  let utcMs = Date.UTC(year, month - 1, day, hour, minute)
  // Ajuster par l'offset Paris (1 ou 2 itérations suffisent en pratique)
  for (let i = 0; i < 3; i++) {
    const offset = getParisOffsetMinutes(new Date(utcMs))
    const candidateMs = utcMs - offset * 60_000
    const candidate = new Date(candidateMs)
    const parts = getParisComponents(candidate)
    if (
      parts.year === year &&
      parts.month === month &&
      parts.day === day &&
      parts.hour === hour &&
      parts.minute === minute
    ) {
      return candidate
    }
    utcMs = candidateMs
  }
  return new Date(utcMs)
}

/** Retourne `now` en Europe/Paris sous forme de Date (UTC interne, mais représente l'heure Paris). */
export function getParisNow(): Date {
  const now = new Date()
  const offset = getParisOffsetMinutes(now)
  return new Date(now.getTime() + offset * 60_000)
}
