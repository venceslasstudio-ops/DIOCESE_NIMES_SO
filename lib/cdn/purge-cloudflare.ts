/**
 * Helper de purge CDN Cloudflare (story 8.3).
 *
 * POST https://api.cloudflare.com/client/v4/zones/<zone>/purge_cache
 * Body : { files: [...] } (max 30 URLs)
 * Auth : Bearer token scoped uniquement `Cache:Purge`.
 *
 * Si les credentials sont manquants ou si l'appel échoue :
 * - log warning
 * - ne bloque PAS le flux appelant (la régénération continue)
 */

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export interface PurgeOptions {
  urls: string[]
}

export interface PurgeResult {
  success: boolean
  purgedCount: number
  error?: string
}

export async function purgeCloudflareCache(opts: PurgeOptions): Promise<PurgeResult> {
  const env = getEnv()
  const zoneId = env.CLOUDFLARE_ZONE_ID
  const token = env.CLOUDFLARE_PURGE_TOKEN

  if (!zoneId || !token) {
    logger.warn({ urlCount: opts.urls.length }, 'feuille.purge.cloudflare.skipped_no_credentials')
    return { success: false, purgedCount: 0, error: 'Missing Cloudflare credentials' }
  }

  if (opts.urls.length === 0) {
    return { success: true, purgedCount: 0 }
  }

  // Cloudflare accepte max 30 URLs par appel
  const chunks: string[][] = []
  for (let i = 0; i < opts.urls.length; i += 30) {
    chunks.push(opts.urls.slice(i, i + 30))
  }

  let totalPurged = 0

  for (const chunk of chunks) {
    try {
      const res = await fetch(`https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ files: chunk }),
      })

      if (!res.ok) {
        const body = await res.text().catch(() => '')
        logger.warn(
          { status: res.status, body, urlCount: chunk.length },
          'feuille.purge.cloudflare.http_error',
        )
        return {
          success: false,
          purgedCount: totalPurged,
          error: `HTTP ${String(res.status)}: ${body}`,
        }
      }

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean
        result?: { id?: string }
      }

      if (!data.success) {
        logger.warn({ data }, 'feuille.purge.cloudflare.api_error')
        return {
          success: false,
          purgedCount: totalPurged,
          error: 'Cloudflare API returned success=false',
        }
      }

      totalPurged += chunk.length
      logger.info({ urlCount: chunk.length, zoneId }, 'feuille.purge.cloudflare.success')
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      logger.warn({ err: msg, urlCount: chunk.length }, 'feuille.purge.cloudflare.exception')
      return { success: false, purgedCount: totalPurged, error: msg }
    }
  }

  return { success: true, purgedCount: totalPurged }
}
