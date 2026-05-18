import { NextResponse, type NextRequest } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { z } from 'zod'

import { createAdminClient, createServerClient } from '@/lib/supabase/server'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getLegalTexts } from '@/lib/payload/getLegalTexts'
import { logger } from '@/lib/logger'
import { getEnv } from '@/lib/env'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const BodySchema = z.object({
  paroisseId: z.number().int().nullable().optional(),
  cguVersion: z.string().min(1),
  confidentialiteVersion: z.string().min(1),
  next: z.string().optional(),
})

export async function POST(request: NextRequest) {
  const startMs = Date.now()
  const env = getEnv()
  const siteUrl = env.NEXT_PUBLIC_SITE_URL

  // ─── CSRF double vérification ───────────────────────────────────────
  const origin = request.headers.get('origin')
  if (!origin || origin !== siteUrl) {
    return NextResponse.json(
      { error: 'Origin invalide' },
      { status: 403, headers: { 'Cache-Control': 'no-store, private' } },
    )
  }

  // ─── Auth ─────────────────────────────────────────────────────────
  const supabase = await createServerClient()
  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser()

  if (!sbUser) {
    return NextResponse.json(
      { error: 'unauthenticated' },
      { status: 401, headers: { 'Cache-Control': 'no-store, private' } },
    )
  }

  // ─── Rate Limit ────────────────────────────────────────────────────
  const rateLimit = await checkKVRateLimit(sbUser.id, 5, 60, 'onboarding_complete')
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Trop de requêtes. Réessayez plus tard.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(rateLimit.retryAfterSeconds),
          'Cache-Control': 'no-store, private',
        },
      },
    )
  }

  // ─── Body parsing ──────────────────────────────────────────────────
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Données invalides' },
      { status: 400, headers: { 'Cache-Control': 'no-store, private' } },
    )
  }

  // ─── Zod validation ───────────────────────────────────────────────
  const parsed = BodySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', issues: parsed.error.issues },
      { status: 422, headers: { 'Cache-Control': 'no-store, private' } },
    )
  }
  const { paroisseId, cguVersion, confidentialiteVersion, next } = parsed.data

  // ─── Safe next ────────────────────────────────────────────────────
  const rawNext = next ?? '/'
  const safeNext =
    rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/\\')
      ? rawNext
      : '/'

  const payload = await getPayload({ config })

  // ─── Récupération user Payload ────────────────────────────────────
  const userRes = await payload.find({
    collection: 'utilisateurs',
    where: { supabase_uid: { equals: sbUser.id } },
    limit: 1,
    overrideAccess: true,
  })
  const userDoc = userRes.docs[0]
  if (!userDoc) {
    logger.warn({ op: 'onboarding.complete_failed', userId: sbUser.id, reason: 'user_not_found' })
    return NextResponse.json(
      { error: 'Utilisateur introuvable.' },
      { status: 404, headers: { 'Cache-Control': 'no-store, private' } },
    )
  }

  // ─── Vérification versions CGU courantes ─────────────────────────
  const legal = await getLegalTexts().catch(() => null)
  const currentCguVersion = legal?.cguVersion ?? '1.0'
  const currentConfVersion = legal?.confidentialiteVersion ?? '1.0'

  if (cguVersion !== currentCguVersion || confidentialiteVersion !== currentConfVersion) {
    logger.warn({
      op: 'onboarding.complete_failed',
      userId: userDoc.id,
      reason: 'version_mismatch',
      providedCgu: cguVersion,
      currentCgu: currentCguVersion,
      providedConf: confidentialiteVersion,
      currentConf: currentConfVersion,
    })
    return NextResponse.json(
      { error: 'Version des conditions obsolète. Rechargez la page.' },
      { status: 422, headers: { 'Cache-Control': 'no-store, private' } },
    )
  }

  // ─── Validation paroisse si fournie ───────────────────────────────
  let resolvedParoisseId: number | undefined
  if (paroisseId !== undefined && paroisseId !== null) {
    const paroisseRes = await payload.find({
      collection: 'paroisses',
      where: { id: { equals: paroisseId } },
      limit: 1,
      overrideAccess: true,
    })
    if (!paroisseRes.docs[0]) {
      return NextResponse.json(
        { error: 'Paroisse invalide.' },
        { status: 422, headers: { 'Cache-Control': 'no-store, private' } },
      )
    }
    resolvedParoisseId = paroisseRes.docs[0].id
  }

  // ─── IP / UA pour preuve légale ───────────────────────────────────
  const ip =
    request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for') ?? 'unknown'
  const ua = request.headers.get('user-agent') ?? 'unknown'

  // ─── Mise à jour utilisateur ──────────────────────────────────────
  const updateData: Record<string, unknown> = {
    acceptedCguVersion: cguVersion,
    acceptedConfidentialiteVersion: confidentialiteVersion,
    // Story 9.7 : champs détaillés d'acceptation
    cguAcceptedAt: new Date().toISOString(),
    cguAcceptedVersion: cguVersion,
    cguAcceptedIp: ip,
    cguAcceptedUserAgent: ua,
    confAcceptedAt: new Date().toISOString(),
    confAcceptedVersion: confidentialiteVersion,
    confAcceptedIp: ip,
    confAcceptedUserAgent: ua,
  }
  if (resolvedParoisseId !== undefined) {
    updateData.paroisse = resolvedParoisseId
  }

  await payload.update({
    collection: 'utilisateurs',
    id: userDoc.id,
    data: updateData,
    overrideAccess: true,
  })

  // ─── Mise à jour JWT Supabase (app_metadata) ─────────────────────
  try {
    const admin = createAdminClient()
    await admin.auth.admin.updateUserById(sbUser.id, {
      app_metadata: {
        cguAccepted: true,
        confAccepted: true,
        cguAcceptedVersion: cguVersion,
        confAcceptedVersion: confidentialiteVersion,
      },
    })
  } catch {
    // Best-effort : le middleware se base sur ces flags.
    // Si échec, la page /onboarding fera la vérification canonique.
  }

  // ─── Audit log ───────────────────────────────────────────────────
  try {
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(userDoc.id),
        action: 'onboarding.complete',
        targetType: 'utilisateur',
        targetId: String(userDoc.id),
        payloadDiff: {
          cguVersion,
          confidentialiteVersion,
          paroisseId: resolvedParoisseId ?? null,
        },
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.error(
      { op: 'onboarding.audit_log_failed', userId: userDoc.id, err: String(err) },
      'audit_log write failed',
    )
  }

  const durationMs = Date.now() - startMs
  logger.info(
    {
      op: 'onboarding.completed',
      userId: userDoc.id,
      paroisseId: resolvedParoisseId ?? null,
      durationMs,
    },
    'onboarding.completed',
  )

  return NextResponse.json(
    { ok: true, redirectTo: safeNext },
    { status: 200, headers: { 'Cache-Control': 'no-store, private' } },
  )
}
