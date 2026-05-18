import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'action-content' })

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

    // Rate-limit : 60 actions / heure / modérateur
    const rl = await checkKVRateLimit(String(moderator.id), 60, 3600, 'mod-action')
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop d'actions. Réessayez plus tard." }, { status: 429 })
    }

    if (!checkCsrf(req)) {
      return NextResponse.json({ error: 'CSRF détecté' }, { status: 403 })
    }

    const body: {
      contentType?: 'commentaire' | 'annonce' | 'mission'
      contentId?: string | number
      action?: 'hide' | 'delete' | 'restore'
      reason?: string
    } = await req.json()
    const { contentType, contentId, action, reason } = body

    if (!contentType || !contentId) {
      return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 })
    }

    if (contentType === 'commentaire') {
      if (action === 'hide') {
        const { error } = await supabase
          .from('annonce_commentaires')
          .update({ is_hidden: true })
          .eq('id', contentId)
        if (error) throw error
      } else if (action === 'delete') {
        const { error } = await supabase
          .from('annonce_commentaires')
          .update({ deleted_at: new Date().toISOString() })
          .eq('id', contentId)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('annonce_commentaires')
          .update({ deleted_at: null, is_hidden: false })
          .eq('id', contentId)
        if (error) throw error
      }
    } else if (contentType === 'annonce') {
      if (action === 'hide') {
        await payload.update({ collection: 'annonces', id: contentId, data: { statut: 'draft' } })
      } else if (action === 'delete') {
        await payload.update({
          collection: 'annonces',
          id: contentId,
          data: { statut: 'archived' },
        })
      } else {
        await payload.update({
          collection: 'annonces',
          id: contentId,
          data: { statut: 'published' },
        })
      }
    } else {
      if (action === 'hide' || action === 'delete') {
        await payload.update({ collection: 'missions', id: contentId, data: { statut: 'annulee' } })
      } else {
        await payload.update({ collection: 'missions', id: contentId, data: { statut: 'ouverte' } })
      }
    }

    // Audit log
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(moderator.id),
        action: 'moderation.content.action',
        targetType: contentType,
        targetId: String(contentId),
        payloadDiff: { action, reason: reason ?? '' },
      },
    })

    logger.info(
      { moderatorId: moderator.id, contentType, contentId, action },
      'moderation.content.action',
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error({ error }, 'action_content_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
