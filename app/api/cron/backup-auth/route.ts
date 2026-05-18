export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createGzip } from 'node:zlib'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { verifyCronToken } from '@/lib/push/cron-auth'
import { encryptWithPublicKey } from '@/lib/backup/gpg'
import { dumpAuthUsers } from '@/lib/backup/auth-dump'
import { logBackupEvent } from '@/lib/backup/audit'
import { getAuthBackupsToDelete } from '@/lib/backup/rotation'

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const env = getEnv()
  const startMs = Date.now()
  const date = new Date().toISOString().slice(0, 10)

  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    logger.warn({}, 'backup.auth.skip: Supabase non configuré')
    return NextResponse.json({ ok: true, action: 'skipped', reason: 'supabase_not_configured' })
  }

  if (!env.GPG_PUBLIC_KEY) {
    logger.warn({}, 'backup.auth.skip: GPG_PUBLIC_KEY manquante')
    return NextResponse.json({ ok: true, action: 'skipped', reason: 'gpg_public_key_missing' })
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY)

  try {
    logger.info({}, 'backup.auth.start')

    const users = await dumpAuthUsers()
    const json = JSON.stringify(users, null, 2)
    const jsonBytes = new TextEncoder().encode(json)

    // Gzip in-memory (suffisant pour ~2 MB)
    const gz = await new Promise<Uint8Array>((resolve, reject) => {
      const stream = createGzip({ level: 9 })
      const chunks: Buffer[] = []
      stream.on('data', (c: Buffer) => chunks.push(c))
      stream.on('end', () => {
        resolve(new Uint8Array(Buffer.concat(chunks)))
      })
      stream.on('error', reject)
      stream.end(Buffer.from(jsonBytes))
    })

    // GPG encrypt
    const encrypted = await encryptWithPublicKey(env.GPG_PUBLIC_KEY, gz)

    // Upload
    const uploadPath = `auth/${date}.json.gz.gpg`
    const { error: uploadError } = await supabase.storage
      .from('backups')
      .upload(uploadPath, Buffer.from(encrypted), {
        upsert: true,
        contentType: 'application/octet-stream',
      })

    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`)
    }

    logger.info(
      { path: uploadPath, count: users.length, size: encrypted.length },
      'backup.auth.uploaded',
    )

    // Rotation : 30 jours
    const { data: existingFiles, error: listError } = await supabase.storage
      .from('backups')
      .list('auth')
    if (!listError) {
      const names = existingFiles
        .map((f) => f.name)
        .filter((n): n is string => typeof n === 'string')
      const toDelete = getAuthBackupsToDelete(names)
      for (const name of toDelete) {
        await supabase.storage.from('backups').remove([`auth/${name}`])
        logger.info({ name }, 'backup.auth.rotation.deleted')
      }
    }

    const durationMs = Date.now() - startMs
    await logBackupEvent('auth', 'completed', {
      size: encrypted.length,
      durationMs,
      count: users.length,
    })

    return NextResponse.json({
      ok: true,
      path: uploadPath,
      count: users.length,
      size: encrypted.length,
      durationMs,
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    logger.error({ error: msg }, 'backup.auth.error')
    await logBackupEvent('auth', 'failed', { error: msg })
    return NextResponse.json({ ok: false, error: msg }, { status: 500 })
  }
}
