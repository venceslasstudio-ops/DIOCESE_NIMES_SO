import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

import config from '@payload-config'

export interface DbHealth {
  ok: boolean
  latency: number
  error?: string
}

const PING_TIMEOUT_MS = 3000

/**
 * Pingue la base de données en exécutant `SELECT 1` via le pool pg de Payload.
 * Utilisé par l'endpoint /api/health (UptimeRobot, healthcheck Cloudflare).
 *
 * Timeout : 3s (au-delà, on considère la DB comme indisponible — évite que
 * l'endpoint health hang derrière un TCP qui ne ferme pas).
 */
export async function pingDb(): Promise<DbHealth> {
  const start = performance.now()
  try {
    const payload = await getPayload({ config })
    const adapter = payload.db as unknown as PostgresAdapter
    await Promise.race([
      adapter.pool.query('SELECT 1'),
      new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error('pingDb timeout (' + String(PING_TIMEOUT_MS) + 'ms)'))
        }, PING_TIMEOUT_MS)
      }),
    ])
    return { ok: true, latency: Math.round(performance.now() - start) }
  } catch (err) {
    return {
      ok: false,
      latency: Math.round(performance.now() - start),
      error: err instanceof Error ? err.message : String(err),
    }
  }
}
