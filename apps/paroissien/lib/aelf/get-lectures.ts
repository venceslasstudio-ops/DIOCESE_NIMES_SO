import { unstable_cache } from 'next/cache'
import { createAnonClient } from '../supabase/server'
import type { AelfResponse, AelfResult } from './types'

const AELF_BASE = 'https://api.aelf.org/v1'

/**
 * Lectures du jour — pour paroissien on lit d'abord le cache Payload `aelf_cache`
 * (peuplé par l'app principale) ; à défaut on tape l'API AELF directement.
 *
 * Pas d'écriture vers `aelf_cache` ici : on est en lecture seule. Si l'app
 * principale a un trou, on dégrade en iframe AELF.
 */
export const getLecturesDuJour = unstable_cache(
  async (date: string): Promise<AelfResult> => {
    // 1) Cache Payload
    try {
      const supabase = createAnonClient()
      const { data } = await supabase
        .from('aelf_cache')
        .select('donnees,updated_at')
        .eq('date', date)
        .limit(1)
        .maybeSingle()
      if (data) {
        const row = data as { donnees: unknown; updated_at: string }
        const isStale =
          new Date().getTime() - new Date(row.updated_at).getTime() > 24 * 60 * 60 * 1000
        if (!isStale && row.donnees) {
          return row.donnees as AelfResponse
        }
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('[aelf] cache lookup failed', e)
    }

    // 2) API AELF directe (3s timeout)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3000)
    try {
      const res = await fetch(`${AELF_BASE}/messes/${date}/france`, {
        signal: controller.signal,
        headers: { Accept: 'application/json', 'User-Agent': 'ParoissienNSO/1.0' },
      })
      if (!res.ok) {
        return { fallbackIframeUrl: `https://www.aelf.org/${date}/romain/messe` }
      }
      const json = (await res.json()) as AelfResponse
      return json
    } catch {
      return { fallbackIframeUrl: `https://www.aelf.org/${date}/romain/messe` }
    } finally {
      clearTimeout(timeoutId)
    }
  },
  ['aelf-lectures-paroissien'],
  { tags: ['aelf'], revalidate: 86400 },
)

export function isAelfFallback(r: AelfResult): r is { fallbackIframeUrl: string } {
  return 'fallbackIframeUrl' in r
}
