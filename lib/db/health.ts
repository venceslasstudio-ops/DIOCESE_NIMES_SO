import { Pool } from 'pg'

import { getEnv } from '@/lib/env'

export interface DbHealth {
  ok: boolean
  latency: number
  error?: string
}

// Timeout du ping. La connexion (TCP+TLS vers le pooler Supabase) est rapide
// car ce module n'initialise PAS Payload — contrairement à `getPayload()`, qui
// reconstruit la config (25 collections / 9 globals) et alourdit le cold start
// de la fonction serverless de plusieurs secondes. /api/health reste léger et
// répond vite même à froid.
const PING_TIMEOUT_MS = 8000

// Pool dédié au healthcheck, réutilisé entre invocations chaudes (singleton
// par isolate). max:1 suffit pour un simple `SELECT 1`.
let healthPool: Pool | null = null

function getHealthPool(): Pool {
  if (!healthPool) {
    healthPool = new Pool({
      connectionString: getEnv().DATABASE_URL,
      max: 1,
      connectionTimeoutMillis: PING_TIMEOUT_MS,
      idleTimeoutMillis: 10000,
    })
    // Évite qu'une erreur de connexion idle ne crash le process serverless.
    healthPool.on('error', () => {
      healthPool = null
    })
  }
  return healthPool
}

/**
 * Pingue la base via une connexion `pg` légère (sans initialiser Payload).
 * Utilisé par /api/health (UptimeRobot, healthcheck Cloudflare).
 */
export async function pingDb(): Promise<DbHealth> {
  const start = performance.now()
  try {
    await Promise.race([
      getHealthPool().query('SELECT 1'),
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
