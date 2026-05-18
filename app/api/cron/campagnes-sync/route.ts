import { NextResponse } from 'next/server'

import { getPayload } from '@/lib/payload/getPayloadHMR'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { syncCampagnes } from '@/lib/dons/sync-campagnes'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const env = getEnv()
  const authHeader = request.headers.get('authorization')
  const expected = `Bearer ${env.CRON_INTERNAL_TOKEN ?? env.CRON_SECRET ?? ''}`

  if (authHeader !== expected) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const start = Date.now()
  const payload = await getPayload()

  try {
    const result = await syncCampagnes({ payload, reason: 'cron' })
    logger.info({ ...result, durationMs: Date.now() - start }, 'campagnes.cron.sync-done')
    return NextResponse.json(result)
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    logger.error({ error: error.message }, 'campagnes.cron.sync-failed')
    return NextResponse.json(
      { error: error.message, durationMs: Date.now() - start },
      { status: 500 },
    )
  }
}
