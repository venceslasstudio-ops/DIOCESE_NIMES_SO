import React from 'react'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { getLogger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { sendEmail } from '@/lib/email/resend'
import ModerationSuspensionEmail from '@/emails/moderation-suspension'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'compte-action' })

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

    // Rate-limit : 30 actions / heure / modérateur
    const rl = await checkKVRateLimit(String(fullUser.id), 30, 3600, 'mod-compte-action')
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop d'actions. Réessayez plus tard." }, { status: 429 })
    }

    if (!checkCsrf(req)) {
      return NextResponse.json({ error: 'CSRF détecté' }, { status: 403 })
    }

    const body: {
      userId?: string | number
      action?: 'verify' | 'suspend'
      reason?: string
    } = await req.json()
    const { userId, action, reason } = body

    if (!userId) {
      return NextResponse.json({ error: 'userId requis' }, { status: 400 })
    }

    const targetUser = await payload
      .findByID({
        collection: 'utilisateurs',
        id: userId,
      })
      .catch(() => null)

    if (!targetUser) {
      return NextResponse.json({ error: 'Utilisateur introuvable' }, { status: 404 })
    }

    if (action === 'verify') {
      await payload.update({
        collection: 'utilisateurs',
        id: userId,
        data: { verifie: true },
      })

      logger.info({ moderatorId: fullUser.id, userId }, 'moderation.user.verified')
      return NextResponse.json({ success: true })
    } else {
      await payload.update({
        collection: 'utilisateurs',
        id: userId,
        data: { archived: true, archivedAt: new Date().toISOString() },
      })

      // Email de notification
      const email = (targetUser as { email?: string }).email
      if (email) {
        try {
          await sendEmail({
            to: email,
            subject: 'Suspension de votre compte',
            react: React.createElement(ModerationSuspensionEmail, {
              reason: reason ?? 'Non respect de la charte communautaire',
              durationHours: 720,
            }),
          })
        } catch (err) {
          logger.warn({ err, userId }, 'compte_suspend_email_failed')
        }
      }

      logger.info(
        { moderatorId: fullUser.id, userId, reason: reason ?? '' },
        'moderation.user.suspended',
      )
      return NextResponse.json({ success: true })
    }
  } catch (error) {
    logger.error({ error }, 'compte_action_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
