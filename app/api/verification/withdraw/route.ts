import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/**
 * POST /api/verification/withdraw
 * Retire une demande de vérification en cours.
 */
export async function POST(_request: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'verification-requests',
    where: {
      and: [{ user: { equals: user.id } }, { status: { in: ['en_attente', 'en_traitement'] } }],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  const request = docs[0]
  if (!request) {
    return NextResponse.json(
      { error: 'Aucune demande en cours à retirer' },
      { status: 409, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  await payload.update({
    collection: 'verification-requests',
    id: (request as { id: number }).id,
    data: { status: 'retire' } as unknown as Record<string, unknown>,
    overrideAccess: true,
  })

  logger.info(
    { userId: user.id, requestId: (request as { id: number }).id, op: 'verification.withdrawn' },
    'verification.withdrawn',
  )

  // Audit log
  try {
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(user.id),
        action: 'verification.withdraw',
        targetType: 'verification-requests',
        targetId: String((request as { id: number }).id),
        payloadDiff: { from: (request as { status?: string }).status, to: 'retire' },
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.warn({ err, userId: user.id }, 'audit-log.withdraw.failed')
  }

  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'private, no-store' } })
}
