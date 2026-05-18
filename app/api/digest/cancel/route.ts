export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { verifyValidationToken } from '@/lib/notifications/digest-validation-token'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const runIdStr = searchParams.get('runId')
  const token = searchParams.get('token')
  const reason = searchParams.get('reason') ?? 'Annulé par un relecteur pilote'

  if (!runIdStr || !token) {
    return redirectToAdmin(null, 'error', 'Paramètres manquants (runId ou token)')
  }

  const runId = Number(runIdStr)
  if (!Number.isFinite(runId) || runId <= 0) {
    return redirectToAdmin(null, 'error', 'runId invalide')
  }

  const payload = await getPayload({ config })

  // ─── Trouver le run ─────────────────────────────────────────────────────
  const runResult = await payload.find({
    collection: 'digest-runs',
    where: { id: { equals: runId } },
    limit: 1,
    depth: 0,
  })
  const run = runResult.docs[0]
  if (!run) {
    return redirectToAdmin(runId, 'error', 'Run introuvable')
  }

  // ─── Trouver le user via token ───────────────────────────────────────────
  const pilotIds = (run.pilotRecipientIds ?? []).map((p) => p.userId).filter((id) => id > 0)
  if (pilotIds.length === 0) {
    return redirectToAdmin(runId, 'error', 'Aucun destinataire pilote trouvé')
  }

  let validUserId: number | null = null
  for (const userId of pilotIds) {
    if (verifyValidationToken(token, runId, userId, 'cancel')) {
      validUserId = userId
      break
    }
  }

  if (!validUserId) {
    logger.warn({ runId, op: 'digest.cancel.invalid_token' }, 'digest.cancel.invalid_token')
    return redirectToAdmin(runId, 'error', 'Token invalide ou expiré')
  }

  // ─── Rate limit ──────────────────────────────────────────────────────────
  const rl = await checkKVRateLimit(`digest-cancel:${String(validUserId)}`, 10, 60, 'dc')
  if (!rl.allowed) {
    return redirectToAdmin(runId, 'error', 'Trop de tentatives — réessayez dans quelques minutes')
  }

  // ─── Vérifier le rôle au moment du click ────────────────────────────────
  const userResult = await payload.find({
    collection: 'utilisateurs',
    where: { id: { equals: validUserId } },
    limit: 1,
    depth: 0,
    select: { role: true, archived: true },
  })
  const user = userResult.docs[0] as { role?: string | null; archived?: boolean | null } | undefined
  if (!user || user.archived === true || !['super-admin', 'pretre'].includes(user.role ?? '')) {
    logger.warn({ runId, userId: validUserId, role: user?.role }, 'digest.cancel.unauthorized_role')
    return redirectToAdmin(runId, 'error', 'Rôle insuffisant — annulation refusée')
  }

  // ─── Autoriser l'annulation depuis awaiting_validation ou validated ────────
  if (!['awaiting_validation', 'validated'].includes(run.status)) {
    return redirectToAdmin(
      runId,
      'already_processed',
      `Ce run ne peut plus être annulé (statut : ${run.status})`,
    )
  }

  // ─── Annuler ─────────────────────────────────────────────────────────────
  await payload.update({
    collection: 'digest-runs',
    id: runId,
    data: {
      status: 'cancelled',
      cancelledReason: reason.slice(0, 1000),
      cancelledBy: validUserId,
    },
  })

  logger.info({ runId, cancelledBy: validUserId, cancelledReason: reason }, 'digest.cancelled')

  return redirectToAdmin(runId, 'cancelled', 'Digest annulé avec succès.')
}

function redirectToAdmin(runId: number | null, result: string, message: string): NextResponse {
  const base = getEnv().SITE_URL ?? getEnv().NEXT_PUBLIC_SITE_URL
  const path = runId
    ? `/admin/digest/${String(runId)}?result=${result}&msg=${encodeURIComponent(message)}`
    : `/admin/digest?result=${result}&msg=${encodeURIComponent(message)}`
  return NextResponse.redirect(new URL(path, base || 'http://localhost:3000'))
}
