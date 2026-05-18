export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import * as Sentry from '@sentry/nextjs'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { verifyCronToken } from '@/lib/push/cron-auth'
import { logBackupEvent } from '@/lib/backup/audit'

const JOBS = ['postgres', 'storage', 'auth', 'meilisearch']
const THRESHOLD_MS = 36 * 60 * 60 * 1000 // 36h

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const env = getEnv()
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    logger.warn({}, 'backup.freshness.skip: Supabase non configuré')
    return NextResponse.json({ ok: true, action: 'skipped', reason: 'supabase_not_configured' })
  }

  try {
    logger.info({}, 'backup.freshness.start')
    const payload = await getPayload({ config })
    const now = new Date()
    const alerts: string[] = []

    for (const job of JOBS) {
      const { docs } = await payload.find({
        collection: 'audit-logs',
        where: {
          action: { equals: `backup.${job}.completed` },
        },
        sort: '-createdAt',
        limit: 1,
        overrideAccess: true,
      })

      const last = docs[0]
      const lastTime = last ? new Date(last.createdAt).getTime() : 0
      const ageMs = now.getTime() - lastTime

      if (!last || ageMs > THRESHOLD_MS) {
        const msg = `Backup ${job} manquant ou vieux (> 36h)`
        logger.error({ job, ageMs }, 'backup.freshness.alert')
        Sentry.captureMessage(msg, {
          level: 'error',
          tags: { category: 'backup-freshness', job },
          extra: { ageMs, lastAckAt: last?.createdAt },
        })
        alerts.push(job)
      } else {
        logger.info({ job, ageMs }, 'backup.freshness.ok')
      }
    }

    await logBackupEvent('freshness', 'completed', { count: alerts.length })

    if (alerts.length > 0) {
      return NextResponse.json({ ok: true, missing: alerts }, { status: 200 })
    }

    return NextResponse.json({ ok: true, message: 'All backups fresh' })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    logger.error({ error: msg }, 'backup.freshness.error')
    await logBackupEvent('freshness', 'failed', { error: msg })
    return NextResponse.json({ ok: false, error: msg }, { status: 500 })
  }
}
