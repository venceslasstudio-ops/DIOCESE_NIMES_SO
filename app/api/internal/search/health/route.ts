export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { getSearchProvider } from '@/lib/search/providers/get-provider'

export async function GET(req: NextRequest) {
  // ─── Auth admin ──────────────────────────────────────────────────────────
  const auth = req.headers.get('authorization')
  const expected = `Bearer ${getEnv().CRON_INTERNAL_TOKEN ?? ''}`
  if (!auth || auth !== expected) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  // ─── Healthcheck provider ────────────────────────────────────────────────
  const provider = getSearchProvider()
  const start = Date.now()
  const health = await provider.healthCheck()
  const latencyMs = Date.now() - start

  logger.info({ provider: provider.name, ok: health.ok, latencyMs }, 'search.health.internal_check')

  return NextResponse.json({
    provider: provider.name,
    ok: health.ok,
    latencyMs: health.latencyMs,
    version: health.version,
    totalLatencyMs: latencyMs,
  })
}
