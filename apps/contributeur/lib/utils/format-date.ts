import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns'
import { fr } from 'date-fns/locale'

/**
 * "il y a 3 h", "hier", "il y a 2 j", etc. Retourne `''` si date invalide.
 */
export function formatRelativeFr(input: string | Date | null | undefined): string {
  if (!input) return ''
  const d = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(d.getTime())) return ''
  if (isToday(d)) {
    return formatDistanceToNow(d, { addSuffix: true, locale: fr })
  }
  if (isYesterday(d)) return 'hier'
  return formatDistanceToNow(d, { addSuffix: true, locale: fr })
}

/**
 * Format absolu type "ven. 17 mai · 14:30" ou "Sam. 18 mai" (capitalize),
 * via le pattern date-fns standard. Retourne `''` si date invalide.
 */
export function formatDateFr(
  input: string | Date | null | undefined,
  pattern = "EEE d MMM '·' HH:mm",
): string {
  if (!input) return ''
  const d = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(d.getTime())) return ''
  return format(d, pattern, { locale: fr })
}

/** "il y a 18 min", "il y a 5 h", "hier", "il y a 2 j" — version compacte. */
export function formatTimeCompactFr(input: string | Date | null | undefined): string {
  if (!input) return ''
  const d = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(d.getTime())) return ''
  const diffMs = Date.now() - d.getTime()
  const min = Math.floor(diffMs / 60000)
  if (min < 1) return 'à l’instant'
  if (min < 60) return `il y a ${String(min)} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `il y a ${String(h)} h`
  if (isYesterday(d)) return 'hier'
  const j = Math.floor(h / 24)
  if (j < 7) return `il y a ${String(j)} j`
  return formatDateFr(d, 'd MMM')
}
