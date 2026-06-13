import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

import config from '@payload-config'

export interface DbHealth {
  ok: boolean
  latency: number
  error?: string
}

// 10s : sur Vercel serverless (Hobby), une instance froide doit établir sa
// première connexion via le pooler Supabase avant le `SELECT 1` — ce cold
// connect prend ~3-5s. Un timeout à 3s produisait des 503 systématiques sur
// l'endpoint health (toujours froid car peu de trafic) alors que la DB est
// saine (les requêtes à chaud répondent en ~0,2s). 10s garde un garde-fou
// contre un TCP qui ne ferme pas, sans faux négatifs au cold start.
const PING_TIMEOUT_MS = 10000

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
