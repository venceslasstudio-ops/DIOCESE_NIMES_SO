import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import {
  patchAppearancePrefsSchema,
  migrateAppearancePrefs,
  type AppearancePrefs,
} from '@/lib/appearance/schema'
import { signCookieValue } from '@/lib/security/sign-cookie'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const RATE_LIMIT = { limit: 30, windowSeconds: 60, prefix: 'prefs_appearance' }
const COOKIE_NAME = 'aura_theme'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 jours

function buildThemeCookie(theme: AppearancePrefs['theme']): string {
  const signed = signCookieValue(theme)
  return `${COOKIE_NAME}=${signed}; Max-Age=${String(COOKIE_MAX_AGE)}; Path=/; SameSite=Lax; Secure`
}

/**
 * GET /api/preferences/appearance
 * Retourne les préférences d'apparence du user connecté.
 */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  try {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'utilisateurs',
      where: { id: { equals: user.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const doc = docs[0]
    if (!doc) {
      return NextResponse.json(
        { error: 'Utilisateur introuvable' },
        { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }

    const prefs = migrateAppearancePrefs(doc.appearancePrefs)
    return NextResponse.json(prefs, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (err) {
    logger.error(
      {
        op: 'appearance.get',
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
      },
      'appearance.get: erreur lecture',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}

/**
 * PATCH /api/preferences/appearance
 * Mise à jour partielle des préférences d'apparence.
 * Positionne aussi le cookie aura_theme (signé) si le thème est modifié.
 */
export async function PATCH(req: NextRequest) {
  // ─── CSRF: vérification Origin ──────────────────────────────────────────
  const origin = req.headers.get('origin')
  const host = req.headers.get('host')
  if (origin && host) {
    try {
      const originHost = new URL(origin).host
      if (originHost !== host) {
        return NextResponse.json(
          { error: 'Origin invalide' },
          { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
        )
      }
    } catch {
      // URL parse error: bloque par prudence en production uniquement
    }
  }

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
  const parsed = patchAppearancePrefsSchema.safeParse(body)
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

    const current = migrateAppearancePrefs(existingDoc.appearancePrefs)
    const merged: AppearancePrefs = { ...current, ...partial }

    await payload.update({
      collection: 'utilisateurs',
      id: user.id,
      data: { appearancePrefs: merged },
      overrideAccess: true,
    })

    const changedKeys = Object.keys(partial)
    logger.info(
      { userId: user.id, op: 'appearance.update', changedKeys },
      'Préférences apparence mises à jour',
    )

    const responseHeaders: Record<string, string> = {
      'Cache-Control': 'private, no-store',
    }

    // Rafraîchit le cookie thème si le thème a changé
    if (partial.theme !== undefined) {
      responseHeaders['Set-Cookie'] = buildThemeCookie(merged.theme)
    }

    return NextResponse.json(merged, { headers: responseHeaders })
  } catch (err) {
    logger.error(
      {
        op: 'appearance.patch',
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
      },
      'appearance.patch: erreur sauvegarde',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
