import { unstable_cache } from 'next/cache'
import { AelfClient } from './client'
import type { AelfResponse } from './types'

const client = new AelfClient()

/**
 * Lectures du jour avec double cache :
 *  1. unstable_cache (ISR, par date) — évite toute requête DB si Next.js a le résultat
 *  2. Cache Payload DB dans AelfClient — fallback si le cache ISR est invalidé
 *
 * La clé inclut la date → chaque jour a son propre bucket ; pas de risque de servir
 * des lectures d'un autre jour. TTL 24h car les lectures ne changent pas dans la journée.
 */
export function getLecturesDuJour(
  date: string,
): Promise<AelfResponse | { fallbackIframeUrl: string }> {
  return unstable_cache(() => client.getLecturesDuJour(date), ['aelf-lectures', date], {
    tags: ['aelf', `aelf:${date}`],
    revalidate: 86400,
  })()
}
