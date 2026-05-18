export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createGzip } from 'zlib'
import { pipeline } from 'stream/promises'
import { Writable } from 'stream'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { verifyCronToken } from '@/lib/push/cron-auth'
import { encryptWithPublicKey } from '@/lib/backup/gpg'
import { listStorageObjects, downloadStorageObject } from '@/lib/backup/storage-archive'
import { logBackupEvent } from '@/lib/backup/audit'
import { getBackupsToDelete } from '@/lib/backup/rotation'

const BUCKETS = ['medias', 'pdf', 'avatars']

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!verifyCronToken(authHeader)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const env = getEnv()
  const startMs = Date.now()
  const date = new Date().toISOString().slice(0, 10)

  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    logger.warn({}, 'backup.storage.skip: Supabase non configuré')
    return NextResponse.json({ ok: true, action: 'skipped', reason: 'supabase_not_configured' })
  }

  if (!env.GPG_PUBLIC_KEY) {
    logger.warn({}, 'backup.storage.skip: GPG_PUBLIC_KEY manquante')
    return NextResponse.json({ ok: true, action: 'skipped', reason: 'gpg_public_key_missing' })
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY)
  let totalObjects = 0
  let totalSize = 0

  try {
    logger.info({}, 'backup.storage.start')

    const tar = await import('tar-stream')
    const pack = tar.pack()
    const gzipStream = createGzip({ level: 9 })

    const gzChunks: Buffer[] = []
    const collector = new Writable({
      write(chunk: Buffer, _encoding, callback) {
        gzChunks.push(chunk)
        callback()
      },
    })

    // Pipeline streaming : pack → gzip → collector (évite de garder le TAR complet en mémoire)
    const pipelinePromise = pipeline(pack, gzipStream, collector)

    for (const bucket of BUCKETS) {
      logger.info({ bucket }, 'backup.storage.bucket.indexing')
      const objects = await listStorageObjects(bucket)

      for (const obj of objects) {
        totalObjects++
        totalSize += obj.size

        try {
          const data = await downloadStorageObject(bucket, obj.name)
          const pathInArchive = `${bucket}/${obj.name}`
          pack.entry({ name: pathInArchive, size: data.length }, Buffer.from(data))
          logger.info({ path: pathInArchive, size: data.length }, 'backup.storage.object.indexed')
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err)
          logger.error(
            { bucket, path: obj.name, error: msg },
            'backup.storage.object.download_failed',
          )
        }
      }
    }

    pack.finalize()
    await pipelinePromise

    const gzBuffer = Buffer.concat(gzChunks)

    // GPG encrypt
    const encrypted = await encryptWithPublicKey(env.GPG_PUBLIC_KEY, new Uint8Array(gzBuffer))

    // Upload
    const uploadPath = `storage/${date}.tar.gz.gpg`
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
      { path: uploadPath, size: encrypted.length, objects: totalObjects, totalSize },
      'backup.storage.archive.uploaded',
    )

    // Rotation
    const { data: existingFiles, error: listError } = await supabase.storage
      .from('backups')
      .list('storage')
    if (!listError) {
      const names = existingFiles
        .map((f) => f.name)
        .filter((n): n is string => typeof n === 'string')
      const toDelete = getBackupsToDelete(names)
      for (const name of toDelete) {
        await supabase.storage.from('backups').remove([`storage/${name}`])
        logger.info({ name }, 'backup.storage.rotation.deleted')
      }
    }

    const durationMs = Date.now() - startMs
    await logBackupEvent('storage', 'completed', {
      size: encrypted.length,
      durationMs,
      count: totalObjects,
    })

    return NextResponse.json({
      ok: true,
      path: uploadPath,
      objects: totalObjects,
      size: encrypted.length,
      durationMs,
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    logger.error({ error: msg }, 'backup.storage.error')
    await logBackupEvent('storage', 'failed', { error: msg, count: totalObjects })
    return NextResponse.json({ ok: false, error: msg }, { status: 500 })
  }
}
