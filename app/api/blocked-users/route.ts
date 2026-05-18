import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { invalidateBlockCache } from '@/lib/blocked/is-blocked'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const RATE_LIMIT = { limit: 20, windowSeconds: 3600, prefix: 'blocked_users' }

/**
 * GET /api/blocked-users
 * Liste paginée des utilisateurs bloqués par le user connecté.
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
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

  const url = new URL(req.url)
  const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '20', 10), 50)
  const cursor = url.searchParams.get('cursor') ?? undefined

  try {
    const payload = await getPayload({ config })
    const { docs, nextPage } = await payload.find({
      collection: 'blocked-users',
      where: { user: { equals: user.id } },
      limit,
      ...(cursor ? { page: parseInt(cursor, 10) } : {}),
      depth: 1,
      sort: '-createdAt',
      overrideAccess: true,
    })

    const items = docs.map((doc) => {
      const d = doc
      const blockedUser = typeof d.blocked === 'object' ? d.blocked : null
      return {
        id: d.id,
        blockedUserId: blockedUser?.id ?? (typeof d.blocked === 'number' ? d.blocked : null),
        name: blockedUser && 'nom' in blockedUser ? blockedUser.nom : 'Utilisateur inconnu',
        photoUrl:
          blockedUser && 'photoUrl' in blockedUser
            ? (blockedUser as { photoUrl?: string | null }).photoUrl
            : null,
        photoSaintSlug:
          blockedUser && 'photoSaintSlug' in blockedUser
            ? (blockedUser as { photoSaintSlug?: string | null }).photoSaintSlug
            : null,
        reason: d.reason,
        note: d.note,
        createdAt: d.createdAt,
      }
    })

    return NextResponse.json(
      { items, nextCursor: nextPage?.toString() ?? null },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (err) {
    logger.error(
      {
        op: 'blocked-users.get',
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
      },
      'blocked-users.get: erreur',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}

/**
 * POST /api/blocked-users
 * Bloque un utilisateur.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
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

  // ─── Body parsing ────────────────────────────────────────────────────────
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { error: 'Données invalides' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const { blockedUserId, reason, note } = body as Record<string, unknown>
  const blockedUserIdStr =
    typeof blockedUserId === 'number' || typeof blockedUserId === 'string'
      ? String(blockedUserId)
      : ''

  if (!blockedUserIdStr || blockedUserIdStr === String(user.id)) {
    return NextResponse.json(
      { error: 'Auto-blocage interdit' },
      { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  try {
    const payload = await getPayload({ config })

    // Vérifier que le doc cible existe
    const { docs: targetDocs } = await payload.find({
      collection: 'utilisateurs',
      where: { id: { equals: blockedUserId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (targetDocs.length === 0) {
      return NextResponse.json(
        { error: 'Utilisateur introuvable' },
        { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }

    const doc = await payload.create({
      collection: 'blocked-users',
      data: {
        user: user.id,
        blocked: blockedUserId,
        reason: typeof reason === 'string' ? reason : undefined,
        note: typeof note === 'string' ? note : undefined,
        createdAt: new Date().toISOString(),
      } as unknown as Record<string, unknown>,
      overrideAccess: true,
    } as unknown as Parameters<typeof payload.create>[0])

    invalidateBlockCache(String(user.id), blockedUserIdStr)

    logger.info(
      { actorId: user.id, targetId: blockedUserIdStr, reason, op: 'user.blocked' },
      'Utilisateur bloqué',
    )

    // Audit log
    try {
      await payload.create({
        collection: 'audit-logs',
        data: {
          userId: String(user.id),
          action: 'user.blocked',
          targetType: 'utilisateurs',
          targetId: blockedUserIdStr,
          payloadDiff: { reason: typeof reason === 'string' ? reason : undefined },
        },
        overrideAccess: true,
      })
    } catch (auditErr) {
      logger.error(
        {
          op: 'user.blocked.audit',
          err: auditErr instanceof Error ? auditErr.message : String(auditErr),
        },
        'Audit log failed',
      )
    }

    return NextResponse.json(
      { id: doc.id, blockedUserId, reason, note },
      { status: 201, headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    // Unique constraint violation
    if (msg.includes('unique') || msg.includes('duplicate')) {
      return NextResponse.json(
        { error: 'Déjà bloqué' },
        { status: 409, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    logger.error(
      { op: 'blocked-users.post', userId: user.id, err: msg },
      'blocked-users.post: erreur',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
