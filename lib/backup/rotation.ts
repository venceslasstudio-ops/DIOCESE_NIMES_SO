/**
 * Détermine si un backup daté doit être conservé selon la politique de rétention :
 * - 7 derniers jours (quotidiens)
 * - 4 samedis (hebdomadaires)
 * - 12 premiers du mois (mensuels)
 *
 * @param dateStr   Date du backup au format YYYY-MM-DD
 * @param now       Date de référence (défaut = aujourd'hui)
 */
export function shouldKeepBackup(dateStr: string, now = new Date()): boolean {
  const date = new Date(dateStr + 'T00:00:00Z')
  const ageMs = now.getTime() - date.getTime()
  const ageDays = Math.floor(ageMs / (1000 * 60 * 60 * 24))

  if (ageDays < 0) return true // Future — conserver par défaut

  // Quotidiens : 7 derniers jours
  if (ageDays < 7) return true

  // Hebdomadaires : samedis, 4 dernières semaines
  if (ageDays < 28 && date.getUTCDay() === 6) return true

  // Mensuels : 1er du mois, 12 derniers mois
  if (ageDays < 365 && date.getUTCDate() === 1) return true

  return false
}

/**
 * Filtre une liste de noms de fichiers (format `<YYYY-MM-DD>.*`) et retourne
 * ceux qui doivent être supprimés.
 */
export function getBackupsToDelete(fileNames: string[], now = new Date()): string[] {
  const extractDate = (name: string): string | null => {
    const m = /^(\d{4}-\d{2}-\d{2})/.exec(name)
    return m?.[1] ?? null
  }

  return fileNames.filter((name) => {
    const d = extractDate(name)
    if (!d) return false // ne pas toucher les fichiers sans date
    return !shouldKeepBackup(d, now)
  })
}

/**
 * Rotation simple : 30 jours (utilisée pour les backups Auth).
 */
export function getAuthBackupsToDelete(fileNames: string[], now = new Date()): string[] {
  const extractDate = (name: string): string | null => {
    const m = /^(\d{4}-\d{2}-\d{2})/.exec(name)
    return m?.[1] ?? null
  }

  return fileNames.filter((name) => {
    const d = extractDate(name)
    if (!d) return false
    const date = new Date(d + 'T00:00:00Z')
    const ageMs = now.getTime() - date.getTime()
    const ageDays = Math.floor(ageMs / (1000 * 60 * 60 * 24))
    return ageDays >= 30
  })
}
