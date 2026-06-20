import * as React from 'react'
import { revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { canModerate } from '@/lib/payload/access'
import { createNotification } from '@/lib/notifications/create-notification'
import { sendEmail } from '@/lib/email/resend'
import VerificationRejectedEmail from '@/lib/email/templates/verification-rejected'
import { verificationRejectSchema } from '@/lib/verification/schema'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/**
 * POST /api/admin/verification/[id]/reject
 * Refuse une demande de vérification avec motif.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user || !canModerate(user)) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const { id: requestId } = await params
  const reqId = Number(requestId)
  if (Number.isNaN(reqId)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Données invalides' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const parsed = verificationRejectSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', issues: parsed.error.issues },
      { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const { motifRefus } = parsed.data

  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'verification-requests',
    where: { id: { equals: reqId } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const reqDoc = docs[0]
  if (!reqDoc) {
    return NextResponse.json(
      { error: 'Demande non trouvée' },
      { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const r = reqDoc as {
    status: string
    user: number | { id: number; email?: string; nom?: string }
  }
  if (r.status !== 'en_attente' && r.status !== 'en_traitement') {
    return NextResponse.json(
      { error: 'La demande doit être en attente ou en traitement pour être refusée' },
      { status: 409, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const targetUser = typeof r.user === 'object' ? r.user : null
  const targetUserId = targetUser ? targetUser.id : (r.user as number)

  // Anti-self-verify
  if (targetUserId === user.id) {
    return NextResponse.json(
      { error: 'Un modérateur ne peut pas refuser sa propre demande' },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const now = new Date().toISOString()
  await payload.update({
    collection: 'verification-requests',
    id: reqId,
    data: { status: 'refuse', decidedAt: now, motifRefus, traitePar: user.id },
    overrideAccess: true,
  } as never)

  // Invalide les compteurs cachés de l'espace contributeur (inbox, tuiles, badges).
  revalidateTag('c-moderation')

  logger.info(
    {
      moderatorId: user.id,
      userId: targetUserId,
      requestId: reqId,
      motifLen: motifRefus.length,
      op: 'verification.rejected',
    },
    'verification.rejected',
  )

  // Audit log
  try {
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(user.id),
        action: 'verification.reject',
        targetType: 'verification-requests',
        targetId: String(reqId),
        payloadDiff: { status: 'refuse', motifLen: motifRefus.length },
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.warn({ err, requestId: reqId }, 'audit-log.reject.failed')
  }

  // Notifier le user
  await createNotification(payload, {
    userId: targetUserId,
    type: 'moderation',
    title: 'Ta demande de vérification a été refusée',
    body: motifRefus.slice(0, 100),
    url: '/parametres/verification',
    groupKey: `verification-${reqId.toString()}`,
  })

  // Email au user
  const targetEmail = targetUser?.email
  const targetNom = targetUser?.nom ?? ''
  if (targetEmail) {
    try {
      await sendEmail({
        to: targetEmail,
        subject: 'Ta demande de vérification a été refusée',
        react: React.createElement(VerificationRejectedEmail, {
          userName: targetNom,
          motifRefus,
          baseUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nimes-sud.catholique.fr',
        }),
      })
    } catch (err) {
      logger.warn({ err, userId: targetUserId }, 'verification.rejected-email.failed')
    }
  }

  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'private, no-store' } })
}
