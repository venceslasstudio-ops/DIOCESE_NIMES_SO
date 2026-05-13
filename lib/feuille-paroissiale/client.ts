/**
 * Helper client pour construire les URLs publiques de la feuille paroissiale.
 *
 * Story 8.3 — Endpoint public `/api/feuille/[paroisse]`
 */

export interface GetFeuilleUrlOptions {
  download?: boolean
  version?: number
}

/**
 * Construit l'URL publique de téléchargement de la feuille paroissiale.
 *
 * @param paroisseSlug  Slug de la paroisse (whitelist 5 slugs)
 * @param week          Semaine au format `yyyy-Www` (défaut = semaine courante côté serveur)
 * @param options       `download=1`, `version=N`
 * @returns URL absolue ou relative selon le contexte
 */
export function getFeuilleUrl(
  paroisseSlug: string,
  week?: string,
  options?: GetFeuilleUrlOptions,
): string {
  const params = new URLSearchParams()

  if (week) {
    params.set('week', week)
  }

  if (options?.download) {
    params.set('download', '1')
  }

  if (options?.version != null) {
    params.set('version', String(options.version))
  }

  const query = params.toString()
  return `/api/feuille/${paroisseSlug}${query ? `?${query}` : ''}`
}
