import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import * as Sentry from '@sentry/nextjs'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const env = getEnv()
  const token = req.headers.get('authorization')?.replace('Bearer ', '')

  if (!env.BACKUP_ACK_TOKEN || token !== env.BACKUP_ACK_TOKEN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const job = typeof body.job === 'string' ? body.job : 'unknown'
  const status = typeof body.status === 'string' ? body.status : 'unknown'
  const durationMs = typeof body.durationMs === 'number' ? body.durationMs : undefined
  const size = typeof body.size === 'number' ? body.size : undefined
  const error = typeof body.error === 'string' ? body.error : undefined

  try {
    const payload = await getPayload({ config })
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: `system:backup-ack:${job}`,
        action: `backup.${job}.${status}`,
        targetType: 'backup',
        targetId: job,
        payloadDiff: {
          status,
          durationMs,
          size,
          error,
          receivedAt: new Date().toISOString(),
        },
      },
      overrideAccess: true,
    })

    // Vérifier 2 échecs consécutifs
    if (status === 'failed') {
      const { docs } = await payload.find({
        collection: 'audit-logs',
        where: {
          action: { equals: `backup.${job}.failed` },
        },
        sort: '-createdAt',
        limit: 2,
        overrideAccess: true,
      })
      if (docs.length >= 2) {
        const msg = `Backup ${job} failed 2× consecutive`
        logger.error({ job }, 'backup.ack.consecutive_failures')
        Sentry.captureMessage(msg, {
          level: 'error',
          tags: { category: 'backup-failure', job },
        })
      }
    }

    logger.info({ job, status, durationMs, size }, 'backup.ack.received')
    return NextResponse.json({ ok: true })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    logger.error({ job, error: msg }, 'backup.ack.write_failed')
    return NextResponse.json({ error: 'AuditLog write failed' }, { status: 500 })
  }
}
