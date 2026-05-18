export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { createClient } from '@supabase/supabase-js'
import { revalidateTag } from 'next/cache'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { getLogger } from '@/lib/logger'
import { getSupabasePublicConfig, getSupabaseSecretKey } from '@/lib/env'
import { anonymizeUser } from '@/lib/account/anonymize-user'
import { cleanupUserResources } from '@/lib/account/cleanup-user-resources'
import { anonymizeContributions } from '@/lib/account/anonymize-contributions'

// Batch size : 20 max — chaque user prend 2-5s (delete medias + anonymize + Supabase Auth).
// 20 × 3s = 60s, marge sous le timeout Cloudflare Pages 30s/cold + 60s/hot.
const BATCH_SIZE = 20

// Retry Supabase Auth delete : 3 tentatives avec backoff exponentiel.

interface AnySupabaseAdmin {
  auth: { admin: { deleteUser: (uid: string) => Promise<{ error: { message?: string } | null }> } }
}

async function deleteSupabaseAuthWithRetry(
  supabase: AnySupabaseAdmin,
  supabaseUid: string,
  logger: ReturnType<typeof getLogger>,
  userId: string | number,
): Promise<{ ok: boolean; attempts: number; error?: string }> {
  const delays: number[] = [0, 500, 2000]
  for (let i = 0; i < delays.length; i++) {
    const delay = delays[i] ?? 0
    if (delay > 0) await new Promise((r) => setTimeout(r, delay))
    try {
      const { error } = await supabase.auth.admin.deleteUser(supabaseUid)
      if (!error) return { ok: true, attempts: i + 1 }
      // user_not_found = déjà supprimé → succès idempotent
      if (error.message?.toLowerCase().includes('not found')) {
        return { ok: true, attempts: i + 1 }
      }
      logger.warn(
        { userId, supabaseUid, attempt: i + 1, err: error.message },
        'account.deletion.supabase.auth.retry',
      )
    } catch (err) {
      logger.warn(
        {
          userId,
          supabaseUid,
          attempt: i + 1,
          err: err instanceof Error ? err.message : String(err),
        },
        'account.deletion.supabase.auth.retry',
      )
    }
  }
  return { ok: false, attempts: delays.length, error: 'max-retries-exceeded' }
}

export async function POST(req: NextRequest) {
  const logger = getLogger({ requestId: 'cron-deletion-execute' })

  if (!verifyCronToken(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const payload = await getPayload({ config })
  const now = new Date().toISOString()

  const usersRes = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [
        { pendingDeletionAt: { less_than_equal: now } },
        { deletionConfirmedAt: { not_equals: null } },
        { archived: { not_equals: true } },
      ],
    },
    limit: BATCH_SIZE,
    overrideAccess: true,
  })

  const users = usersRes.docs as unknown as Record<string, unknown>[]
  let processed = 0
  let supabaseAuthFailed = 0

  for (const user of users) {
    const userId = user.id as string | number
    const supabaseUid = user.supabase_uid as string | null | undefined

    try {
      logger.info({ userId }, 'account.deletion.executing')
      const startMs = Date.now()

      // 1. Anonymiser
      await anonymizeUser(payload, userId)

      // 2. Cleanup ressources (medias, tokens, sessions, etc.)
      const { resourcesFreed } = await cleanupUserResources(payload, userId, supabaseUid)

      // 3. Anonymiser contributions
      anonymizeContributions(payload, userId, supabaseUid)

      // 4. Supprimer Supabase Auth avec retry exponentiel
      let authResult: { ok: boolean; attempts: number; error?: string } = {
        ok: true,
        attempts: 0,
      }
      if (supabaseUid) {
        const { url } = getSupabasePublicConfig()
        const key = getSupabaseSecretKey()
        const supabase = createClient(url, key, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
        authResult = await deleteSupabaseAuthWithRetry(supabase, supabaseUid, logger, userId)
        if (!authResult.ok) {
          supabaseAuthFailed++
          logger.error(
            { userId, supabaseUid, attempts: authResult.attempts },
            'account.deletion.supabase.auth.failed',
          )
          // Tag DB pour reprise au prochain cron run (laisser pendingDeletionAt + flag).
          try {
            await payload.update({
              collection: 'utilisateurs',
              id: userId,
              data: { supabaseAuthDeletionPending: true } as Record<string, unknown>,
              overrideAccess: true,
            })
          } catch {
            // Champ optionnel : si pas présent dans schema, ignorer silencieusement.
          }
        }
      }

      // 5. Invalider les caches summaries (le profil n'existe plus côté UI).
      try {
        revalidateTag(`parametres-summary:${String(userId)}`)
      } catch (err) {
        logger.warn({ userId, err }, 'account.deletion.revalidate.failed')
      }

      logger.info(
        {
          userId,
          durationMs: Date.now() - startMs,
          resourcesFreed,
          supabaseAuthOk: authResult.ok,
          supabaseAuthAttempts: authResult.attempts,
        },
        'account.deletion.executed',
      )

      processed++
    } catch (err) {
      logger.error({ userId, err }, 'account.deletion.execute.error')
    }
  }

  return NextResponse.json({
    ok: true,
    processed,
    totalPending: users.length,
    supabaseAuthFailed,
  })
}
