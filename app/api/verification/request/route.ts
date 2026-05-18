import * as React from 'react'
import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { canRequestVerification } from '@/lib/verification/can-request'
import { verificationRequestSchema } from '@/lib/verification/schema'
import { createNotification } from '@/lib/notifications/create-notification'
import { sendEmail } from '@/lib/email/resend'
import VerificationPendingUserEmail from '@/lib/email/templates/verification-pending-user'
import VerificationPendingModEmail from '@/lib/email/templates/verification-pending-mod'
import { logger } from '@/lib/logger'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'

export const dynamic = 'force-dynamic'

const RATE_LIMIT = { limit: 2, windowSeconds: 24 * 60 * 60, prefix: 'verif_req' }

/**
 * POST /api/verification/request
 * Crée une demande de vérification de compte.
 */
export async function POST(request: NextRequest) {
  const start = Date.now()
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  if (user.verifie === true) {
    return NextResponse.json(
      { error: 'Compte déjà vérifié' },
      { status: 409, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // ─── Rate limit KV (defense-in-depth) ───────────────────────────────
  const rateLimit = await checkKVRateLimit(
    String(user.id),
    RATE_LIMIT.limit,
    RATE_LIMIT.windowSeconds,
    RATE_LIMIT.prefix,
  )
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Trop de demandes. Réessayez plus tard.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateLimit.retryAfterSeconds),
          'Cache-Control': 'private, no-store',
        },
      },
    )
  }

  // ─── Body parsing ──────────────────────────────────────────────────
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Données invalides' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // ─── Zod validation ────────────────────────────────────────────────
  const parsed = verificationRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', issues: parsed.error.issues },
      { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const data = parsed.data

  const payload = await getPayload({ config })

  // ─── Cooldown / can-request check (DB-side) ────────────────────────
  const canRequest = await canRequestVerification(user.id, payload)
  if (!canRequest.allowed) {
    logger.info(
      { userId: user.id, reason: canRequest.reason, op: 'verification.cooldown_blocked' },
      'verification.cooldown_blocked',
    )
    return NextResponse.json(
      {
        error: 'Demande non autorisée',
        reason: canRequest.reason,
        cooldownHoursRemaining: canRequest.cooldownHoursRemaining,
      },
      { status: 409, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // ─── Validate paroisse exists ────────────────────────────────────────
  const { docs: paroisseDocs } = await payload.find({
    collection: 'paroisses',
    where: { id: { equals: data.paroisseId } },
    limit: 1,
    depth: 0,
  })
  if (paroisseDocs.length === 0) {
    return NextResponse.json(
      { error: 'Paroisse invalide' },
      { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
  const paroisse = paroisseDocs[0]

  // ─── Create request ────────────────────────────────────────────────
  const created = await payload.create({
    collection: 'verification-requests',
    data: {
      user: user.id,
      paroisseFrequentee: data.paroisseId,
      nomComplet: data.nomComplet,
      commentOnMeConnait: data.commentOnMeConnait ?? null,
      sources: { source: data.source },
      status: 'en_attente',
    },
    overrideAccess: true,
  } as never)

  const durationMs = Date.now() - start
  logger.info(
    {
      userId: user.id,
      requestId: (created as { id?: number }).id,
      source: data.source,
      durationMs,
      op: 'verification.requested',
    },
    'verification.requested',
  )

  // ─── Notification in-app au user ───────────────────────────────────
  await createNotification(payload, {
    userId: user.id,
    type: 'moderation',
    title: 'Demande de vérification envoyée',
    body: 'Un modérateur va examiner ta demande.',
    url: '/parametres/verification',
    groupKey: `verification-${String((created as { id?: number }).id ?? 'new')}`,
  })

  // ─── Email au user ─────────────────────────────────────────────────
  if (user.email) {
    try {
      await sendEmail({
        to: user.email,
        subject: 'Ta demande de vérification a bien été reçue',
        react: React.createElement(VerificationPendingUserEmail, {
          userName: user.nom,
          baseUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nimes-sud.catholique.fr',
        }),
      })
    } catch (err) {
      logger.warn({ err, userId: user.id }, 'verification.pending-user-email.failed')
    }
  }

  // ─── Email aux modérateurs ─────────────────────────────────────────
  try {
    const { docs: modos } = await payload.find({
      collection: 'utilisateurs',
      where: {
        or: [{ role: { equals: 'moderateur' } }, { role: { equals: 'super-admin' } }],
      },
      limit: 50,
      depth: 0,
      overrideAccess: true,
    })
    for (const mod of modos) {
      try {
        const modEmail = (mod as { email?: string }).email
        if (!modEmail) continue
        await sendEmail({
          to: modEmail,
          subject: 'Nouvelle demande de vérification',
          react: React.createElement(VerificationPendingModEmail, {
            userEmail: user.email,
            paroisseNom: (paroisse as { nom?: string }).nom ?? '',
            baseUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nimes-sud.catholique.fr',
          }),
        })
      } catch (err) {
        logger.warn(
          { err, userId: user.id, modId: (mod as { id?: number }).id },
          'verification.pending-mod-email.single-failed',
        )
      }
    }
  } catch (err) {
    logger.warn({ err, userId: user.id }, 'verification.pending-mod-email.failed')
  }

  return NextResponse.json(
    { request: created },
    { status: 201, headers: { 'Cache-Control': 'private, no-store' } },
  )
}
