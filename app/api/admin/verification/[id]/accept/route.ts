import * as React from 'react'
import { revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { canModerate } from '@/lib/payload/access'
import { createNotification } from '@/lib/notifications/create-notification'
import { sendEmail } from '@/lib/email/resend'
import VerificationAcceptedEmail from '@/lib/email/templates/verification-accepted'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/**
 * POST /api/admin/verification/[id]/accept
 * Accepte une demande de vérification et active le compte.
 */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'verification-requests',
    where: { id: { equals: reqId } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const request = docs[0]
  if (!request) {
    return NextResponse.json(
      { error: 'Demande non trouvée' },
      { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const r = request as {
    status: string
    user: number | { id: number; email?: string; nom?: string }
    createdAt?: string
  }
  if (r.status !== 'en_attente' && r.status !== 'en_traitement') {
    return NextResponse.json(
      { error: 'La demande doit être en attente ou en traitement pour être acceptée' },
      { status: 409, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const targetUser = typeof r.user === 'object' ? r.user : null
  const targetUserId = targetUser ? targetUser.id : (r.user as number)

  // Anti-self-verify
  if (targetUserId === user.id) {
    return NextResponse.json(
      { error: 'Un modérateur ne peut pas accepter sa propre demande' },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const now = new Date().toISOString()
  await payload.update({
    collection: 'verification-requests',
    id: reqId,
    data: { status: 'accepte', decidedAt: now, traitePar: user.id },
    overrideAccess: true,
    user,
  } as never)

  // Invalide les compteurs cachés de l'espace contributeur (inbox, tuiles, badges).
  revalidateTag('c-moderation')

  // Mettre à jour l'utilisateur — passer `user` pour que les hooks Payload
  // qui lisent `req.user` (anti-escalade role, garde verifie) reconnaissent
  // le caller comme super-admin/modérateur.
  await payload.update({
    collection: 'utilisateurs',
    id: targetUserId,
    data: { verifie: true },
    overrideAccess: true,
    user,
  } as never)

  const createdAt = r.createdAt ? new Date(r.createdAt) : new Date()
  const latencyHours = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60)
  logger.info(
    {
      moderatorId: user.id,
      userId: targetUserId,
      requestId: reqId,
      latencyHours,
      op: 'verification.accepted',
    },
    'verification.accepted',
  )

  // Audit log
  try {
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(user.id),
        action: 'verification.accept',
        targetType: 'verification-requests',
        targetId: String(reqId),
        payloadDiff: { status: 'accepte', userId: targetUserId },
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.warn({ err, requestId: reqId }, 'audit-log.accept.failed')
  }

  // Notifier le user
  await createNotification(payload, {
    userId: targetUserId,
    type: 'moderation',
    title: 'Ta demande de vérification a été acceptée',
    body: 'Bienvenue dans la communauté vérifiée !',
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
        subject: 'Bienvenue dans la communauté vérifiée !',
        react: React.createElement(VerificationAcceptedEmail, {
          userName: targetNom,
          baseUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nimes-sud.catholique.fr',
        }),
      })
    } catch (err) {
      logger.warn({ err, userId: targetUserId }, 'verification.accepted-email.failed')
    }
  }

  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'private, no-store' } })
}
