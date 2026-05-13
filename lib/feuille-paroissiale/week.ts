/**
 * Helpers de calcul de semaine ISO 8601 avec timezone Europe/Paris.
 *
 * Gère le DST (changement d'heure été/hiver) en utilisant Intl.DateTimeFormat
 * pour les conversions locales avant calcul.
 */

const PARIS_TZ = 'Europe/Paris'

function toParisParts(d: Date): {
  year: number
  month: number
  day: number
  weekday: number
} {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: PARIS_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  })
  const parts = fmt.formatToParts(d)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const year = parseInt(get('year'), 10)
  const month = parseInt(get('month'), 10)
  const day = parseInt(get('day'), 10)
  const wd = get('weekday')
  const weekdayMap: Record<string, number> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7,
  }
  const weekday = weekdayMap[wd] ?? 7
  return { year, month, day, weekday }
}

function parisDateFromParts(year: number, month: number, day: number): Date {
  // On construit une date locale Paris en créant un timestamp approximatif
  // puis en ajustant par itération simple (max 3 itérations).
  let candidate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0))
  for (let i = 0; i < 3; i++) {
    const p = toParisParts(candidate)
    const diffDays = day - p.day
    const diffMonths = month - p.month
    const diffYears = year - p.year
    const totalDiffMs = (diffYears * 365 + diffMonths * 30 + diffDays) * 24 * 60 * 60 * 1000
    if (totalDiffMs === 0) break
    candidate = new Date(candidate.getTime() + totalDiffMs)
  }
  return candidate
}

/**
 * Retourne le lundi 00:00 Europe/Paris de la semaine contenant `date`.
 */
export function getWeekStartParis(date: Date): Date {
  const { year, month, day, weekday } = toParisParts(date)
  // weekday: 1=Mon ... 7=Sun
  const daysBack = weekday - 1
  const mondayDay = day - daysBack
  const monday = parisDateFromParts(year, month, mondayDay)
  // Réinitialiser à 00:00:00.000 Paris en utilisant le format local
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: PARIS_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = fmt.formatToParts(monday)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const y = parseInt(get('year'), 10)
  const m = parseInt(get('month'), 10)
  const d = parseInt(get('day'), 10)
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0))
}

/**
 * Retourne le label ISO 8601 `yyyy-Www` pour la semaine contenant `date`.
 * Basé sur le jour de la semaine Paris (lundi = début de semaine ISO).
 */
export function getWeekIsoLabel(date: Date): string {
  const weekStart = getWeekStartParis(date)
  // Utiliser l'algorithme ISO standard avec la date UTC du lundi Paris
  const d = new Date(
    Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate()),
  )
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((+d - +yearStart) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear().toString()}-W${weekNo.toString().padStart(2, '0')}`
}

/**
 * Retourne le début (lundi) et fin (dimanche 23:59:59.999) de la semaine
 * contenant `date`, ainsi que le label ISO.
 */
export function getWeekRange(date: Date): { start: Date; end: Date; isoLabel: string } {
  const start = getWeekStartParis(date)
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 6)
  end.setUTCHours(23, 59, 59, 999)
  const isoLabel = getWeekIsoLabel(date)
  return { start, end, isoLabel }
}
