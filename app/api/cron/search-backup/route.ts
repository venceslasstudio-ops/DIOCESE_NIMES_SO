export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { MeiliSearch } from 'meilisearch'
import { createClient } from '@supabase/supabase-js'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { verifyCronToken } from '@/lib/push/cron-auth'

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const env = getEnv()
  const host = env.MEILI_HOST
  const masterKey = process.env.MEILI_MASTER_KEY

  if (!host || !masterKey) {
    logger.warn({}, 'search.backup.skip: Meilisearch non configuré')
    return NextResponse.json({ ok: true, action: 'skipped', reason: 'meilisearch_not_configured' })
  }

  const client = new MeiliSearch({ host, apiKey: masterKey })

  try {
    // 1. Trigger snapshot
    const task = await client.createSnapshot()
    const taskUid = (task as { taskUid: number }).taskUid
    logger.info({ taskUid }, 'search.backup.snapshot_triggered')

    // 2. Log vers Supabase Storage (bucket backups)
    if (env.SUPABASE_URL && env.SUPABASE_SECRET_KEY) {
      const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY)
      const date = new Date().toISOString().slice(0, 10)
      const path = `meilisearch/${date}.snapshot.txt`
      const logContent = `Snapshot triggered ${date} — task ${String(taskUid)}`

      const { data, error } = await supabase.storage
        .from('backups')
        .upload(path, Buffer.from(logContent), {
          upsert: true,
          contentType: 'text/plain',
        })

      if (error) {
        logger.error({ error }, 'search.backup.upload_failed')
        return NextResponse.json(
          { ok: false, error: 'Upload échoué', detail: error.message },
          { status: 500 },
        )
      }

      logger.info({ path: data.path }, 'search.backup.log_uploaded')
      return NextResponse.json({ ok: true, taskUid, logPath: data.path })
    }

    logger.info({ taskUid }, 'search.backup.snapshot_ok_no_upload')
    return NextResponse.json({ ok: true, taskUid, action: 'snapshot_only' })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    logger.error({ err }, 'search.backup.error')
    return NextResponse.json({ ok: false, error: msg }, { status: 500 })
  }
}
