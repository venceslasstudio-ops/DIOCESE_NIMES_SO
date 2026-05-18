import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import {
  privacyPrefsSchema,
  privacyPrefsPartialSchema,
  normalizePrivacyPrefs,
} from '@/lib/privacy/privacy-schema'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const RATE_LIMIT = { limit: 30, windowSeconds: 60, prefix: 'prefs_privacy' }

/**
 * GET /api/preferences/privacy
 * Retourne les préférences confidentialité du user connecté.
 */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const prefs = normalizePrivacyPrefs(user.privacyPrefs)
  return NextResponse.json(prefs, {
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

/**
 * PATCH /api/preferences/privacy
 * Mise à jour partielle des préférences confidentialité.
 */
export async function PATCH(req: NextRequest) {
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

  // ─── Zod validation ──────────────────────────────────────────────────────
  const parsed = privacyPrefsPartialSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', issues: parsed.error.issues },
      { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const partial = parsed.data

  // ─── Merge + Save ────────────────────────────────────────────────────────
  try {
    const payload = await getPayload({ config })

    const { docs } = await payload.find({
      collection: 'utilisateurs',
      where: { id: { equals: user.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const existingDoc = docs[0]
    if (!existingDoc) {
      return NextResponse.json(
        { error: 'Utilisateur introuvable' },
        { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }

    const current = normalizePrivacyPrefs(existingDoc.privacyPrefs)
    const merged = { ...current, ...partial }

    // Deep merge cookies sub-object
    if (partial.cookies && typeof partial.cookies === 'object') {
      merged.cookies = { ...current.cookies, ...partial.cookies }
    }

    // Re-validate full merged object
    const finalParsed = privacyPrefsSchema.safeParse(merged)
    if (!finalParsed.success) {
      return NextResponse.json(
        { error: 'Données invalides', issues: finalParsed.error.issues },
        { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }

    await payload.update({
      collection: 'utilisateurs',
      id: user.id,
      data: { privacyPrefs: finalParsed.data },
      overrideAccess: true,
    })

    const changedKeys = Object.keys(partial)
    logger.info(
      { userId: user.id, op: 'privacy.update', changedKeys },
      'Préférences confidentialité mises à jour',
    )

    return NextResponse.json(finalParsed.data, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (err) {
    logger.error(
      {
        op: 'privacy.patch',
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
      },
      'privacy.patch: erreur sauvegarde',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
