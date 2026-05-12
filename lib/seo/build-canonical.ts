import { getEnv } from '../env'

/**
 * Construit une URL canonique à partir d'un chemin relatif.
 *
 * Règles :
 * - BASE_URL + path
 * - Supprime le trailing slash sauf pour la racine
 * - Conserve les query params s'ils sont passés dans le path (ex: `/?paroisse=bethleem`)
 */
export function buildCanonical(path: string, options?: { keepParoisse?: boolean }): string {
  const base = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  const cleanPath = path.replace(/\/$/, '') || '/'

  if (options?.keepParoisse && cleanPath === '/') {
    return base + '/'
  }

  return base + cleanPath
}
