const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' })

export function formatDateRelative(dateStr: string): string {
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr

  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  // Dates futures : afficher la date complète plutôt qu'un relatif confusant
  if (diffDays < 0) {
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
  }

  if (diffDays < 7) {
    if (diffDays === 0) return "aujourd'hui"
    return rtf.format(-diffDays, 'day')
  }

  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}
