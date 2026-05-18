import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { invalidateBlockCache } from '@/lib/blocked/is-blocked'
import { isModerateur, isSuperAdmin } from '@/lib/payload/access'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const RATE_LIMIT = { limit: 20, windowSeconds: 3600, prefix: 'blocked_users_delete' }

/**
 * DELETE /api/blocked-users/[id]
 * Débloque un utilisateur.
 */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const { id } = await params
  const blockId = parseInt(id, 10)
  if (Number.isNaN(blockId)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // ─── Rate Limit ──────────────────────────────────────────────────────────
  const rateLimit = await checkKVRateLimit(
    String(user.id),
    RATE_LIMIT.limit,
    RATE_LIMIT.windowSeconds,
    RATE_LIMIT.prefix,
  )
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Trop de requêtes. Réessayez plus tard.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateLimit.retryAfterSeconds),
          'Cache-Control': 'private, no-store',
        },
      },
    )
  }

  try {
    const payload = await getPayload({ config })

    // Vérifier que le blocage appartient au user (ou modo/admin)
    const { docs } = await payload.find({
      collection: 'blocked-users',
      where: {
        and: [
          { id: { equals: blockId } },
          ...(isSuperAdmin(user) || isModerateur(user) ? [] : [{ user: { equals: user.id } }]),
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    if (docs.length === 0) {
      return NextResponse.json(
        { error: 'Blocage introuvable' },
        { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }

    const blockDoc = docs[0] as {
      id: number
      user: number | { id: number }
      blocked: number | { id: number }
    }
    const blockedId = typeof blockDoc.blocked === 'object' ? blockDoc.blocked.id : blockDoc.blocked
    const actorId = typeof blockDoc.user === 'object' ? blockDoc.user.id : blockDoc.user

    await payload.delete({
      collection: 'blocked-users',
      id: blockId,
      overrideAccess: true,
    })

    invalidateBlockCache(actorId, blockedId)

    logger.info(
      { actorId: user.id, targetId: blockedId, op: 'user.unblocked' },
      'Utilisateur débloqué',
    )

    // Audit log
    try {
      await payload.create({
        collection: 'audit-logs',
        data: {
          userId: String(user.id),
          action: 'user.unblocked',
          targetType: 'utilisateurs',
          targetId: String(blockedId),
          payloadDiff: {},
        },
        overrideAccess: true,
      })
    } catch (auditErr) {
      logger.error(
        {
          op: 'user.unblocked.audit',
          err: auditErr instanceof Error ? auditErr.message : String(auditErr),
        },
        'Audit log failed',
      )
    }

    return NextResponse.json(
      { success: true },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (err) {
    logger.error(
      {
        op: 'blocked-users.delete',
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
      },
      'blocked-users.delete: erreur',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
