import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { patchNotifPrefsSchema, type NotifPrefs } from '@/lib/notifications/notif-prefs-schema'
import { safeMigratePrefs } from '@/lib/notifications/migrate-prefs'
import { logger } from '@/lib/logger'

const RATE_LIMIT = { limit: 30, windowSeconds: 60, prefix: 'prefs_notif' }

/**
 * Deep merge deux objets de préférences (niveau 2 profondeur suffisant).
 */
function deepMergePrefs(existing: NotifPrefs, partial: unknown): NotifPrefs {
  if (typeof partial !== 'object' || partial === null) return existing

  const p = partial as Record<string, unknown>
  const merged: NotifPrefs = { ...existing }

  if (p.version !== undefined) merged.version = p.version as 2

  if (p.byType && typeof p.byType === 'object') {
    merged.byType = { ...existing.byType }
    const byTypePartial = p.byType as Record<string, unknown>
    for (const key of Object.keys(byTypePartial)) {
      const typedKey = key as keyof NotifPrefs['byType']
      if (existing.byType[typedKey] && typeof byTypePartial[key] === 'object' && byTypePartial[key] !== null) {
        merged.byType[typedKey] = {
          ...existing.byType[typedKey],
          ...(byTypePartial[key] as Record<string, boolean>),
        }
      }
    }
  }

  if (p.byParoisse && typeof p.byParoisse === 'object') {
    merged.byParoisse = { ...existing.byParoisse }
    const byParoissePartial = p.byParoisse as Record<string, unknown>
    for (const key of Object.keys(byParoissePartial)) {
      if (typeof byParoissePartial[key] === 'object' && byParoissePartial[key] !== null) {
        merged.byParoisse[key] = {
          ...(existing.byParoisse[key] ?? { enabled: true }),
          ...(byParoissePartial[key] as Record<string, boolean>),
        }
      }
    }
  }

  if (p.digestEmail && typeof p.digestEmail === 'object') {
    merged.digestEmail = {
      ...existing.digestEmail,
      ...(p.digestEmail as Record<string, unknown>),
    } as NotifPrefs['digestEmail']
  }

  if (p.quietHours && typeof p.quietHours === 'object') {
    merged.quietHours = {
      ...existing.quietHours,
      ...(p.quietHours as Record<string, unknown>),
    } as NotifPrefs['quietHours']
  }

  return merged
}

/**
 * GET /api/preferences/notifications
 * Retourne les préférences notifications du user connecté (v2, migrées auto).
 */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  return NextResponse.json(user.notifPrefs ?? null, {
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

/**
 * PATCH /api/preferences/notifications
 * Met à jour partiellement les préférences notifications.
 * Deep merge + validation Zod + vérification slugs paroisse.
 */
export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // ─── Rate Limit ────────────────────────────────────────────────────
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

  // ─── Body parsing ──────────────────────────────────────────────────
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { error: 'Données invalides' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // ─── Zod validation ────────────────────────────────────────────────
  const parsed = patchNotifPrefsSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', issues: parsed.error.issues },
      { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const partial = parsed.data

  // ─── Paroisse slug validation ──────────────────────────────────────
  if (partial.byParoisse && Object.keys(partial.byParoisse).length > 0) {
    try {
      const payload = await getPayload({ config })
      const { docs: paroisses } = await payload.find({
        collection: 'paroisses',
        limit: 50,
        select: { slug: true },
        depth: 0,
      })
      const allowedSlugs = new Set(paroisses.map((p) => p.slug))
      const invalid = Object.keys(partial.byParoisse).filter((s) => !allowedSlugs.has(s))
      if (invalid.length > 0) {
        return NextResponse.json(
          { error: 'Paroisse invalide', invalid },
          { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
        )
      }
    } catch (err) {
      logger.error(
        { op: 'prefs.patch', userId: user.id, err: err instanceof Error ? err.message : String(err) },
        'prefs.patch: erreur validation paroisses',
      )
      return NextResponse.json(
        { error: 'Erreur interne' },
        { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
  }

  // ─── Merge + Save ──────────────────────────────────────────────────
  try {
    const payload = await getPayload({ config })

    // Récupérer le doc frais pour avoir les prefs actuelles (post-migration)
    const { docs } = await payload.find({
      collection: 'utilisateurs',
      where: { id: { equals: user.id } },
      limit: 1,
      depth: 0,
    })
    const existingDoc = docs[0]
    if (!existingDoc) {
      return NextResponse.json(
        { error: 'Utilisateur introuvable' },
        { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }

    const currentPrefs = safeMigratePrefs(
      existingDoc.notifPrefs,
      user.id,
      undefined,
    ) as NotifPrefs

    const merged = deepMergePrefs(currentPrefs, partial)

    await payload.update({
      collection: 'utilisateurs',
      id: user.id,
      data: { notifPrefs: merged },
      overrideAccess: true,
    })

    const changedKeys = Object.keys(partial)
    logger.info(
      { userId: user.id, op: 'prefs.update', changedKeys },
      'Préférences notifications mises à jour',
    )

    return NextResponse.json(merged, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (err) {
    logger.error(
      { op: 'prefs.patch', userId: user.id, err: err instanceof Error ? err.message : String(err) },
      'prefs.patch: erreur sauvegarde',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
