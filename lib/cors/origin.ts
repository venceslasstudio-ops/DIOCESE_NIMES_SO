/**
 * Helper CORS — allowlist d'origines pour les endpoints publics et privés.
 * Story 9.6 (CORS & cookies audit).
 */

const LOCAL_ORIGINS = ['http://localhost:3000', 'http://127.0.0.1:3000']

const PREVIEW_SUFFIX = '.pages.dev'

/**
 * Vérifie si une origine est autorisée pour un endpoint public (RSS, ICS, sitemap, feuille…).
 * Accepte :
 * - le site canonique
 * - les previews Cloudflare Pages (*.pages.dev)
 * - le localhost en dev
 */
export function isAllowedOriginPublic(origin: string | null, siteUrl: string): boolean {
  if (!origin) return true
  if (origin === siteUrl) return true
  if (origin.endsWith(PREVIEW_SUFFIX)) return true
  if (LOCAL_ORIGINS.includes(origin)) return true
  return false
}

/**
 * Vérifie si une origine est autorisée pour un endpoint privé
 * (push subscribe, messagerie, notifications, admin…).
 * Accepte UNIQUEMENT :
 * - le site canonique
 * - le localhost en dev
 */
export function isAllowedOriginPrivate(origin: string | null, siteUrl: string): boolean {
  if (!origin) return true
  if (origin === siteUrl) return true
  if (LOCAL_ORIGINS.includes(origin)) return true
  return false
}

/**
 * Renvoie l'origine autorisée pour un endpoint donné.
 * Si l'origine fournie n'est pas dans la allowlist, retourne le siteUrl (fallback sécurisé).
 */
export function resolveAllowedOrigin(
  origin: string | null,
  siteUrl: string,
  mode: 'public' | 'private' = 'public',
): string {
  const checker = mode === 'private' ? isAllowedOriginPrivate : isAllowedOriginPublic
  return origin && checker(origin, siteUrl) ? origin : siteUrl
}
