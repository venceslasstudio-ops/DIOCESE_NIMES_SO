import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'bulk-resolve' })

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

    if (!isSuperAdmin(moderator) && !isPretre(moderator) && !isModerateur(moderator)) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }

    // Rate-limit : 5 batch / heure / modérateur
    const rl = await checkKVRateLimit(String(moderator.id), 5, 3600, 'mod-bulk')
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Trop de traitements par lot. Réessayez plus tard.' },
        { status: 429 },
      )
    }

    if (!checkCsrf(req)) {
      return NextResponse.json({ error: 'CSRF détecté' }, { status: 403 })
    }

    const body: {
      ticketIds?: (string | number)[]
      action?: 'resolve' | 'reject'
      note?: string
    } = await req.json()
    const { ticketIds, action, note } = body

    if (!Array.isArray(ticketIds) || ticketIds.length === 0 || ticketIds.length > 25) {
      return NextResponse.json({ error: 'Nombre de tickets invalide (max 25)' }, { status: 400 })
    }

    const newStatut = action === 'resolve' ? 'resolu' : 'rejete'

    await Promise.all(
      ticketIds.map((id) =>
        payload.update({
          collection: 'moderation-tickets',
          id,
          data: { statut: newStatut, ...(note ? { noteModerateur: note } : {}) },
        }),
      ),
    )

    logger.info(
      { moderatorId: moderator.id, count: ticketIds.length, action },
      'moderation.batch_resolve',
    )

    return NextResponse.json({ success: true, count: ticketIds.length })
  } catch (error) {
    logger.error({ error }, 'bulk_resolve_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
