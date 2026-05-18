import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'commentaire-action' })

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
    const fullUser = await payload.findByID({
      collection: 'utilisateurs',
      id: user.id,
    })

    if (!isSuperAdmin(fullUser) && !isPretre(fullUser) && !isModerateur(fullUser)) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
    }

    // Rate-limit : 60 actions / heure / modérateur
    const rl = await checkKVRateLimit(String(fullUser.id), 60, 3600, 'mod-action')
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop d'actions. Réessayez plus tard." }, { status: 429 })
    }

    if (!checkCsrf(req)) {
      return NextResponse.json({ error: 'CSRF détecté' }, { status: 403 })
    }

    const body: { commentId: string; action: 'approve' | 'delete' } = await req.json()
    const { commentId, action } = body

    if (action === 'approve') {
      const { error } = await supabase
        .from('annonce_commentaires')
        .update({ is_flagged: false })
        .eq('id', commentId)

      if (error) throw error

      logger.info({ moderatorId: fullUser.id, commentId }, 'moderation.comment.approved')
      return NextResponse.json({ success: true })
    } else {
      const { error } = await supabase
        .from('annonce_commentaires')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', commentId)

      if (error) throw error

      logger.info({ moderatorId: fullUser.id, commentId }, 'moderation.comment.removed')
      return NextResponse.json({ success: true })
    }
  } catch (error) {
    logger.error({ error }, 'commentaire_action_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
