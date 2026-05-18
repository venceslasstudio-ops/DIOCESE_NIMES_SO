export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { z } from 'zod'

import { logger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { regenerateFeuille } from '@/lib/feuille-paroissiale/regenerate'
import { getWeekStartFromDate } from '@/lib/feuille-paroissiale/enqueue-regeneration'

const bodySchema = z.object({
  paroisseSlug: z.enum([
    'bethleem',
    'notre-dame-des-enfants',
    'caissargues',
    'saint-pierre',
    'saint-cesaire',
  ]),
  weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // YYYY-MM-DD
  force: z.boolean().optional().default(false),
})

export async function POST(req: NextRequest) {
  try {
    // Auth Payload
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })

    if (!user || !['super-admin', 'pretre'].includes(user.role)) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }

    // Rate limit KV (1 req / 10s / user)
    const rateLimit = await checkKVRateLimit(
      `feuille-regen:${String(user.id)}`,
      1,
      10,
      'feuille-regen',
    )
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes', retryAfter: rateLimit.retryAfterSeconds },
        { status: 429 },
      )
    }

    // Body validation
    const json = await req.json()
    const parsed = bodySchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Body invalide', issues: parsed.error.issues },
        { status: 400 },
      )
    }

    const { paroisseSlug, weekStart: weekStartStr, force } = parsed.data
    const weekStart = getWeekStartFromDate(new Date(weekStartStr))

    logger.info(
      { paroisseSlug, weekStart: weekStart.toISOString(), force, userId: user.id },
      'feuille.manual_trigger.start',
    )

    const result = await regenerateFeuille({
      paroisseSlug,
      weekStart,
      triggerSource: 'manual',
      triggerDocId: String(user.id),
      actor: String(user.id),
      payload,
      force,
    })

    return NextResponse.json({ ok: true, result })
  } catch (err) {
    logger.error({ err }, 'feuille.manual_trigger.error')
    const message = err instanceof Error ? err.message : 'Erreur serveur'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
