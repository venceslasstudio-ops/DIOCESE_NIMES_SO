export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { getLogger } from '@/lib/logger'
import { createAdminClient } from '@/lib/supabase/server'
import { getEnv } from '@/lib/env'

/**
 * Cron hebdo de filet de sécurité : supprime les avatars Supabase Storage qui
 * ne sont référencés par aucun utilisateur (photoUrl). Le path attendu :
 *   users/<userId>/avatar-<timestamp>.webp
 *
 * Le endpoint /api/profile/photo fait déjà un cleanup synchrone à chaque upload,
 * mais ce job rattrape les orphelins en cas d'échec du PATCH ou de suppression
 * de compte non finalisée.
 *
 * Seuil de sécurité : on ne touche jamais les fichiers de moins de 24h, pour
 * éviter de couper sous le pied un upload en cours de validation.
 */

const SAFETY_AGE_MS = 24 * 60 * 60 * 1000
const MAX_USERS_PER_RUN = 200

export async function POST(req: NextRequest) {
  const logger = getLogger({ requestId: 'cron-medias-cleanup' })

  if (!verifyCronToken(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const payload = await getPayload({ config })
  const bucket = getEnv().S3_BUCKET_MEDIAS
  const supabase = createAdminClient()

  const start = Date.now()
  let usersScanned = 0
  let orphansRemoved = 0
  let foldersWithOrphans = 0

  try {
    // 1. Charger les photoUrl actuelles (un index pour matcher rapidement).
    const usersRes = await payload.find({
      collection: 'utilisateurs',
      where: { photoUrl: { exists: true } },
      limit: 10_000,
      depth: 0,
      overrideAccess: true,
    })
    const referencedFilenames = new Set<string>()
    for (const u of usersRes.docs) {
      const photoUrl = (u as { photoUrl?: string | null }).photoUrl
      if (!photoUrl) continue
      const match = /\/users\/(\d+)\/(avatar-[^/?]+)/.exec(photoUrl)
      if (match) referencedFilenames.add(`${match[1] ?? ''}/${match[2] ?? ''}`)
    }

    // 2. Lister les dossiers user dans Supabase Storage (paginé).
    const { data: userDirs, error: listErr } = await supabase.storage
      .from(bucket)
      .list('users', { limit: MAX_USERS_PER_RUN })

    if (listErr) {
      logger.error({ err: listErr.message }, 'medias-cleanup.list.error')
      return NextResponse.json({ ok: false, error: 'list-failed' }, { status: 500 })
    }

    const now = Date.now()
    for (const dir of userDirs) {
      // Le name d'un dossier est l'userId. On scanne son contenu.
      const userId = dir.name
      if (!/^\d+$/.test(userId)) continue
      usersScanned++

      const { data: files } = await supabase.storage
        .from(bucket)
        .list(`users/${userId}`, { limit: 50 })
      if (!files || files.length === 0) continue

      const toRemove: string[] = []
      for (const f of files) {
        if (!f.name.startsWith('avatar-')) continue
        const key = `${userId}/${f.name}`
        if (referencedFilenames.has(key)) continue
        // Sécurité : ne pas toucher les fichiers < 24h.
        const createdAt = f.created_at ? new Date(f.created_at).getTime() : now
        if (now - createdAt < SAFETY_AGE_MS) continue
        toRemove.push(`users/${userId}/${f.name}`)
      }

      if (toRemove.length > 0) {
        const { error: removeErr } = await supabase.storage.from(bucket).remove(toRemove)
        if (removeErr) {
          logger.warn(
            { userId, err: removeErr.message, count: toRemove.length },
            'medias-cleanup.remove.error',
          )
        } else {
          orphansRemoved += toRemove.length
          foldersWithOrphans++
        }
      }
    }

    const durationMs = Date.now() - start
    logger.info(
      { usersScanned, orphansRemoved, foldersWithOrphans, durationMs, op: 'medias-cleanup' },
      'medias-cleanup.done',
    )

    return NextResponse.json({
      ok: true,
      usersScanned,
      orphansRemoved,
      foldersWithOrphans,
      durationMs,
    })
  } catch (err) {
    logger.error({ err: err instanceof Error ? err.message : String(err) }, 'medias-cleanup.fatal')
    return NextResponse.json({ ok: false, error: 'fatal' }, { status: 500 })
  }
}
