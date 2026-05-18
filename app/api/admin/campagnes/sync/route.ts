import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'

import { isPretre, isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { syncCampagnes } from '@/lib/dons/sync-campagnes'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'admin-campagnes-sync' })

export async function POST(_request: Request) {
  const start = Date.now()

  // ─── Auth ────────────────────────────────────────────────────────────────
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const payload = await getPayload({ config: configPromise })
  const fullUser = await payload.findByID({
    collection: 'utilisateurs',
    id: user.id,
  })

  if (!isSuperAdmin(fullUser) && !isPretre(fullUser)) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  // ─── Rate limit ──────────────────────────────────────────────────────────
  const rl = await checkKVRateLimit(
    `admin:campagnes-sync:${user.id}`,
    1,
    600, // 10 minutes
  )
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Trop de requêtes — réessayez dans 10 minutes' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
    )
  }

  // ─── Sync ────────────────────────────────────────────────────────────────
  try {
    const result = await syncCampagnes({ payload, reason: 'manual' })
    logger.info(
      { userId: user.id, ...result, durationMs: Date.now() - start },
      'campagnes.admin.sync-done',
    )
    return NextResponse.json(result)
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    logger.error({ userId: user.id, error: error.message }, 'campagnes.admin.sync-failed')
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
