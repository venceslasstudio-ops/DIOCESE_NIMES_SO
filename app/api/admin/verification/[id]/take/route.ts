import { revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { canModerate } from '@/lib/payload/access'
import { createNotification } from '@/lib/notifications/create-notification'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/**
 * POST /api/admin/verification/[id]/take
 * Un modérateur prend en charge une demande (en_attente → en_traitement).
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

  const r = request as { status: string; user: number | { id: number } }
  if (r.status !== 'en_attente') {
    return NextResponse.json(
      { error: 'La demande doit être en attente pour être prise en charge' },
      { status: 409, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  await payload.update({
    collection: 'verification-requests',
    id: reqId,
    data: { status: 'en_traitement', traitePar: user.id },
    overrideAccess: true,
  } as never)

  // Invalide les compteurs cachés de l'espace contributeur (inbox, tuiles, badges).
  revalidateTag('c-moderation')

  const targetUserId = typeof r.user === 'object' ? r.user.id : r.user
  logger.info(
    { moderatorId: user.id, userId: targetUserId, requestId: reqId, op: 'verification.taken' },
    'verification.taken',
  )

  // Audit log
  try {
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(user.id),
        action: 'verification.take',
        targetType: 'verification-requests',
        targetId: String(reqId),
        payloadDiff: { status: 'en_traitement', traitePar: user.id },
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.warn({ err, requestId: reqId }, 'audit-log.take.failed')
  }

  // Notifier le user
  await createNotification(payload, {
    userId: targetUserId,
    type: 'moderation',
    title: "Ta demande est en cours d'examen",
    body: 'Un modérateur examine ta demande de vérification.',
    url: '/parametres/verification',
    groupKey: `verification-${reqId.toString()}`,
  })

  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'private, no-store' } })
}
