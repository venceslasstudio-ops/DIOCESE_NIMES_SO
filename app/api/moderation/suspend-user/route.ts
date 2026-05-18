import React from 'react'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { canModerateUser } from '@/lib/moderation/can-moderate'
import { getLogger } from '@/lib/logger'
import { sendEmail } from '@/lib/email/resend'
import { createNotification } from '@/lib/notifications/create-notification'
import ModerationSuspensionEmail from '@/emails/moderation-suspension'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'suspend-user' })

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

    // Rate-limit : 10 suspensions / heure / modérateur
    const rl = await checkKVRateLimit(String(moderator.id), 10, 3600, 'mod-suspend')
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Trop de suspensions. Réessayez plus tard.' },
        { status: 429 },
      )
    }

    if (!checkCsrf(req)) {
      return NextResponse.json({ error: 'CSRF détecté' }, { status: 403 })
    }

    const body: {
      userId?: string | number
      durationHours?: number
      reason?: string
    } = await req.json()
    const { userId, durationHours, reason } = body

    if (!userId || !durationHours || durationHours <= 0) {
      return NextResponse.json({ error: 'Durée invalide' }, { status: 400 })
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

    // Anti-self-moderation
    if (!canModerateUser(moderator, targetUser)) {
      return NextResponse.json(
        { error: 'Vous ne pouvez pas modérer cet utilisateur.' },
        { status: 403 },
      )
    }

    const suspendedUntil = new Date(Date.now() + durationHours * 60 * 60 * 1000).toISOString()

    await payload.update({
      collection: 'utilisateurs',
      id: userId,
      data: { suspendedUntil },
    })

    // Audit log
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(moderator.id),
        action: 'moderation.user.suspended',
        targetType: 'utilisateur',
        targetId: String(userId),
        payloadDiff: { durationHours, reason, suspendedUntil },
      },
    })

    // Notification in-app
    try {
      await createNotification(payload, {
        userId: typeof userId === 'number' ? userId : Number(userId),
        type: 'moderation',
        title: 'Suspension de votre compte',
        body: `Votre compte est suspendu pendant ${durationHours.toString()} heure${durationHours > 1 ? 's' : ''}.`,
        url: '/parametres',
        groupKey: `moderation-suspend-${String(userId)}`,
      })
    } catch (err) {
      logger.warn({ err, userId }, 'suspend_notification_failed')
    }

    // Send email
    const email = (targetUser as { email?: string }).email
    if (email) {
      try {
        await sendEmail({
          to: email,
          subject: 'Suspension de votre compte',
          react: React.createElement(ModerationSuspensionEmail, {
            reason: reason ?? '',
            durationHours,
          }),
        })
      } catch (err) {
        logger.warn({ err, userId }, 'suspension_email_failed')
      }
    }

    logger.info({ moderatorId: moderator.id, userId, durationHours }, 'moderation.user.suspended')

    return NextResponse.json({ success: true, suspendedUntil })
  } catch (error) {
    logger.error({ error }, 'suspend_user_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
