import type { Payload } from 'payload'

let cache: { mots: string[]; expiresAt: number } | null = null

/**
 * Récupère la liste des mots interdits depuis Payload Globals.
 * Mise en cache en mémoire (TTL: 5 minutes) pour éviter des requêtes DB constantes.
 */
export async function getBadwordList(payload: Payload): Promise<string[]> {
  if (cache && Date.now() < cache.expiresAt) {
    return cache.mots
  }

  try {
    const global = await payload.findGlobal({ slug: 'bad-word-list' })
    if (global.actif === false) {
      cache = { mots: [], expiresAt: Date.now() + 5 * 60 * 1000 }
      return []
    }
    
    const mots: string[] = (global.mots ?? [])
      .map((item: { id?: string | null; mot: string }) => item.mot)
      .filter((mot: string) => typeof mot === 'string' && mot.trim() !== '')
      
    cache = { mots, expiresAt: Date.now() + 5 * 60 * 1000 }
    return mots
  } catch (err) {
    console.error('Erreur getBadwordList', err)
    // En cas d'erreur de la DB, on renvoie une liste vide temporairement (ne pas bloquer l'app)
    return []
  }
}

/**
 * Invalide manuellement le cache en mémoire, utile lors du hook afterChange de BadwordList.
 */
export function invalidateBadwordCache(): void {
  cache = null
}
