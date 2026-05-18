import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'lift-suspension' })

function checkCsrf(req: Request): boolean {
  const origin = req.headers.get('origin') ?? ''
  const allowed = process.env.NEXT_PUBLIC_SITE_URL ?? ''
  if (!allowed) return true
  return origin === allowed || origin.startsWith(allowed)
}

export async function POST(req: Request) {
  try {
    const supabase = await createServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const payload = await getPayload({ config: configPromise })
    const moderator = await payload.findByID({
      collection: 'utilisateurs',
      id: user.id,
    })

    if (!isSuperAdmin(moderator)) {
      return NextResponse.json({ error: 'Accès refusé — super-admin uniquement' }, { status: 403 })
    }

    // Rate-limit : 10 lift / heure / super-admin
    const rl = await checkKVRateLimit(String(moderator.id), 10, 3600, 'mod-lift')
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Trop de levées. Réessayez plus tard.' }, { status: 429 })
    }

    if (!checkCsrf(req)) {
      return NextResponse.json({ error: 'CSRF détecté' }, { status: 403 })
    }

    const body: { userId?: string | number } = await req.json()
    const { userId } = body

    if (!userId) {
      return NextResponse.json({ error: 'userId requis' }, { status: 400 })
    }

    await payload.update({
      collection: 'utilisateurs',
      id: userId,
      data: { suspendedUntil: null },
    })

    // Audit log
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(moderator.id),
        action: 'moderation.user.lifted',
        targetType: 'utilisateur',
        targetId: String(userId),
        payloadDiff: { suspendedUntil: null },
      },
    })

    logger.info({ moderatorId: moderator.id, userId }, 'moderation.user.lifted')

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error({ error }, 'lift_suspension_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
