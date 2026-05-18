import React from 'react'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { createServerClient } from '@/lib/supabase/server'
import { isModerateur, isPretre, isSuperAdmin } from '@/lib/payload/access'
import { canModerateUser } from '@/lib/moderation/can-moderate'
import { shouldAutoSuspend } from '@/lib/moderation/warnings'
import { getLogger } from '@/lib/logger'
import { sendEmail } from '@/lib/email/resend'
import { createNotification } from '@/lib/notifications/create-notification'
import ModerationWarningEmail from '@/emails/moderation-warning'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

const logger = getLogger({ requestId: 'system', route: 'warn-user' })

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

    // Rate-limit : 30 warnings / heure / modérateur
    const rl = await checkKVRateLimit(String(moderator.id), 30, 3600, 'mod-warn')
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop d'avertissements. Réessayez plus tard." },
        { status: 429 },
      )
    }

    if (!checkCsrf(req)) {
      return NextResponse.json({ error: 'CSRF détecté' }, { status: 403 })
    }

    const body: {
      userId?: string | number
      reason?: string
      ticketId?: string | number | null
    } = await req.json()
    const { userId, reason, ticketId } = body

    if (!userId || !reason) {
      return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 })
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

    const currentWarnings = (targetUser as { warningsCount?: number }).warningsCount ?? 0
    const newWarnings = currentWarnings + 1

    const updateData: Record<string, unknown> = { warningsCount: newWarnings }

    // Auto-suspension after 3 warnings
    const willSuspend = shouldAutoSuspend(newWarnings)
    if (willSuspend) {
      const suspendedUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      updateData.suspendedUntil = suspendedUntil
    }

    await payload.update({
      collection: 'utilisateurs',
      id: userId,
      data: updateData,
    })

    // Audit log
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(moderator.id),
        action: 'moderation.user.warned',
        targetType: 'utilisateur',
        targetId: String(userId),
        payloadDiff: { warningsCount: newWarnings, reason, ticketId: ticketId ?? null },
      },
    })

    // Notification in-app
    try {
      await createNotification(payload, {
        userId: typeof userId === 'number' ? userId : Number(userId),
        type: 'moderation',
        title: 'Avertissement de modération',
        body: reason,
        url: '/parametres',
        groupKey: `moderation-warn-${String(userId)}`,
      })
    } catch (err) {
      logger.warn({ err, userId }, 'warn_notification_failed')
    }

    // Send email
    const email = (targetUser as { email?: string }).email
    if (email) {
      try {
        await sendEmail({
          to: email,
          subject: 'Avertissement de modération',
          react: React.createElement(ModerationWarningEmail, { reason }),
        })
      } catch (err) {
        logger.warn({ err, userId }, 'warn_email_failed')
      }
    }

    logger.info({ moderatorId: moderator.id, userId, reason }, 'moderation.user.warned')

    return NextResponse.json({ success: true, warningsCount: newWarnings, suspended: willSuspend })
  } catch (error) {
    logger.error({ error }, 'warn_user_error')
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 })
  }
}
