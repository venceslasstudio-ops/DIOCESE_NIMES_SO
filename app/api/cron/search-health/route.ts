export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'

import { getPayload } from 'payload'
import config from '@payload-config'

import { logger } from '@/lib/logger'
import { getSearchProvider } from '@/lib/search/providers/get-provider'
import { verifyCronToken } from '@/lib/push/cron-auth'

// En mémoire uniquement dans l'instance serverless (acceptable : si 3 requêtes
// consécutives échouent, elles peuvent arriver sur 3 instances différentes,
// mais l'AuditLog consigne chaque échec individuellement).
let consecutiveFailures = 0

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const provider = getSearchProvider()
  const health = await provider.healthCheck()

  if (health.ok) {
    consecutiveFailures = 0
    logger.info({ provider: provider.name, latencyMs: health.latencyMs }, 'search.health.cron_ok')
    return NextResponse.json({ ok: true, provider: provider.name, latencyMs: health.latencyMs })
  }

  consecutiveFailures++
  logger.error(
    { provider: provider.name, consecutiveFailures, latencyMs: health.latencyMs },
    'search.health.cron_failed',
  )

  // Si 3 échecs consécutifs → AuditLog
  if (consecutiveFailures >= 3) {
    try {
      const payload = await getPayload({ config })
      await payload.create({
        collection: 'audit-logs',
        data: {
          userId: 'system-cron',
          action: 'search_health_degraded',
          targetType: 'search',
          targetId: provider.name,
          payloadDiff: {
            consecutiveFailures,
            latencyMs: health.latencyMs,
          },
        },
        overrideAccess: true,
      })
    } catch (err: unknown) {
      logger.error({ err }, 'search.health.audit_log_failed')
    }
  }

  return NextResponse.json(
    { ok: false, provider: provider.name, consecutiveFailures, latencyMs: health.latencyMs },
    { status: 503 },
  )
}
