import { unstable_cache } from 'next/cache'

import { AelfClient } from './client'
import type { AelfOfficeResponse, AelfResponse, OfficeName } from './types'

const client = new AelfClient()

/**
 * Lectures de la messe avec double cache :
 *  1. unstable_cache (ISR, par date) — évite toute requête DB si Next.js a le résultat
 *  2. Cache Payload DB dans AelfClient — fallback si le cache ISR est invalidé
 *
 * Retourne `null` en échec total : l'UI rend l'état dégradé premium
 * (plus de fallback iframe depuis 2026-06-10).
 */
export function getLecturesDuJour(date: string): Promise<AelfResponse | null> {
  // clé v2 : l'ancienne clé stockait la forme { fallbackIframeUrl } d'avant 2026-06-10
  return unstable_cache(() => client.getLecturesDuJour(date), ['aelf-lectures-v2', date], {
    tags: ['aelf', `aelf:${date}`],
    revalidate: 86400,
  })()
}

/** Office de la Liturgie des Heures (laudes/vêpres/complies), même stratégie. */
export function getOfficeDuJour(
  office: OfficeName,
  date: string,
): Promise<AelfOfficeResponse | null> {
  return unstable_cache(() => client.getOffice(office, date), ['aelf-office', office, date], {
    tags: ['aelf', `aelf:${date}`, `aelf:${office}:${date}`],
    revalidate: 86400,
  })()
}
