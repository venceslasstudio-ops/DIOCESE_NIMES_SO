/**
 * Classification des erreurs HTTP renvoyées par l'API REST WordPress diocèse.
 *
 * - "unrecoverable" : auth cassée, post supprimé, ressource introuvable → on
 *   passe le doc en `disabled` côté Payload, on n'essaie plus.
 * - "transient" : 5xx, timeout, 429 → le cron de retry retentera avec
 *   backoff exponentiel.
 *
 * Sans cette classification, un secret invalide (401) déclencherait une
 * boucle de retry infinie + risquerait un ban IP côté WP.
 */

const UNRECOVERABLE_STATUSES = new Set<number>([400, 401, 403, 404, 410, 422])

export function isUnrecoverableHttpStatus(status: number | undefined): boolean {
  if (typeof status !== 'number') return false
  return UNRECOVERABLE_STATUSES.has(status)
}

export function extractHttpStatus(err: unknown): number | undefined {
  const msg = err instanceof Error ? err.message : String(err)
  const match = /HTTP\s+(\d{3})/.exec(msg)
  if (!match?.[1]) return undefined
  return parseInt(match[1], 10)
}

/**
 * Le wpPostId renvoyé par le provider doit être un identifiant numérique
 * stable côté WP. Tout autre format (sentinel "noop", chaîne vide, etc.)
 * est rejeté pour éviter qu'un noop provider corrompe l'état d'un doc en
 * cas d'activation par erreur.
 */
export function isValidWpPostId(wpPostId: unknown): wpPostId is string {
  if (typeof wpPostId !== 'string') return false
  if (wpPostId.length === 0) return false
  if (wpPostId === 'noop') return false
  return /^\d+$/.test(wpPostId)
}
