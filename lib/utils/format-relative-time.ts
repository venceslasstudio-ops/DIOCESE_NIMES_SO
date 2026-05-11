const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' })

/**
 * Formate un timestamp relatif pour les notifications.
 *
 * - < 1 min : "à l'instant"
 * - < 1 h : "il y a X min"
 * - < 24 h : "il y a X h"
 * - hier : "hier"
 * - < 7 jours : "il y a X jours"
 * - sinon : "mar. 2 mai" (sans année si année courante)
 */
export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr

  const now = new Date()
  const diffMs = now.getTime() - date.getTime()

  if (diffMs < 0) {
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
    })
  }

  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 60) return "à l'instant"
  if (diffMin < 60) return rtf.format(-diffMin, 'minute')
  if (diffHour < 24) return rtf.format(-diffHour, 'hour')
  if (diffDay === 1) return 'hier'
  if (diffDay < 7) return rtf.format(-diffDay, 'day')

  const currentYear = now.getFullYear()
  const dateYear = date.getFullYear()
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    ...(dateYear !== currentYear ? { year: 'numeric' } : {}),
  })
}
