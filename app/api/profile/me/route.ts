import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'
import { profileUpdateSchema } from '@/lib/profile/profile-schema'
import { serializeProfile } from '@/lib/profile/serialize-profile'
import { sanitizeBio } from '@/lib/profile/sanitize-bio'
import { validateCustomFields } from '@/lib/profile/custom-field-labels'
import { SAINTS_BY_SLUG } from '@/lib/avatars/saints-catalog'

export const dynamic = 'force-dynamic'
// Utilisateur type is inferred from getCurrentUser return type

const RATE_LIMIT = { limit: 30, windowSeconds: 60, prefix: 'profile_patch' }

function anonymizeIP(ip: string | null | undefined): string {
  if (!ip) return ''
  if (ip.includes(':')) {
    // IPv6 → /48
    const parts = ip.split(':')
    return parts.slice(0, 3).join(':') + '::/48'
  }
  // IPv4 → /24
  return ip.split('.').slice(0, 3).join('.') + '.0/24'
}

async function writeAuditLog(opts: {
  actorId: number
  action: string
  resourceType: string
  resourceId: number
  diff: unknown
  ip: string
  userAgent: string
}) {
  try {
    const payload = await getPayload({ config })
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(opts.actorId),
        action: opts.action,
        targetType: opts.resourceType,
        targetId: String(opts.resourceId),
        payloadDiff: opts.diff as Record<string, unknown>,
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.warn(
      { err: err instanceof Error ? err.message : String(err), actorId: opts.actorId },
      'audit-log.write.failed',
    )
  }
}

/**
 * GET /api/profile/me
 * Retourne le profil de l'utilisateur connecté (filtré, sans champs sensibles).
 */
export async function GET(_request: NextRequest) {
  const start = Date.now()
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const profile = serializeProfile(user)
  const durationMs = Date.now() - start
  logger.info({ userId: user.id, durationMs, op: 'profile.read' }, 'profile.read')

  return NextResponse.json(profile, {
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

/**
 * PATCH /api/profile/me
 * Mise à jour partielle du profil. Zod strict, anti-escalade, audit log.
 */
export async function PATCH(request: NextRequest) {
  const start = Date.now()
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
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Données invalides' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // ─── Anti-escalade : refuser champs interdits ──────────────────────
  if (body && typeof body === 'object') {
    const forbiddenKeys = ['role', 'verifie', 'email', 'supabase_uid', 'paroissesContrib']
    const foundForbidden = forbiddenKeys.filter((k) => k in body)
    if (foundForbidden.length > 0) {
      return NextResponse.json(
        { error: 'Champs non modifiables', fields: foundForbidden },
        { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }

    // Champs publics réservés aux rôles staff
    const staffRoles = new Set(['super-admin', 'pretre', 'contributeur', 'moderateur'])
    const isStaff = staffRoles.has(user.role)
    const publicFields = ['publicProfile', 'bioPublique', 'jobTitle']
    const attemptedPublic = publicFields.filter((k) => k in body)
    if (attemptedPublic.length > 0 && !isStaff) {
      return NextResponse.json(
        { error: 'Champs réservés aux équipes pastorales' },
        { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
  }

  // ─── Zod validation ───────────────────────────────────────────────
  const parsed = profileUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Données invalides', issues: parsed.error.issues },
      { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const data = parsed.data

  // ─── Validation métier ─────────────────────────────────────────────
  if (data.paroisse !== undefined && data.paroisse !== null) {
    try {
      const payload = await getPayload({ config })
      const { docs } = await payload.find({
        collection: 'paroisses',
        where: { id: { equals: data.paroisse } },
        limit: 1,
        depth: 0,
      })
      if (docs.length === 0) {
        return NextResponse.json(
          { error: 'Paroisse invalide' },
          { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
        )
      }
    } catch (err) {
      logger.error(
        {
          op: 'profile.patch',
          userId: user.id,
          err: err instanceof Error ? err.message : String(err),
        },
        'profile.patch: erreur validation paroisse',
      )
      return NextResponse.json(
        { error: 'Erreur interne' },
        { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
  }

  // ─── photoUrl whitelist Supabase Storage ─────────────────────────
  if (data.photoUrl !== undefined && data.photoUrl !== null) {
    const envUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
    const projectRef = process.env.SUPABASE_PROJECT_REF ?? ''
    const allowedPrefixes = [
      envUrl.replace('/auth/v1', '/storage/v1/object/public/medias/'),
      envUrl.replace('/auth/v1', '/storage/v1/object/public/medias'),
      `https://${projectRef}.supabase.co/storage/v1/object/public/medias/`,
      `https://${projectRef}.supabase.co/storage/v1/object/public/medias`,
    ].filter(Boolean)
    const isAllowed = allowedPrefixes.some((prefix) => data.photoUrl?.startsWith(prefix))
    if (!isAllowed) {
      return NextResponse.json(
        { error: 'URL photo non autorisée' },
        { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
  }

  // ─── bio sanitize ────────────────────────────────────────────────
  let sanitizedBio: string | null | undefined = data.bio
  if (data.bio !== undefined) {
    sanitizedBio = sanitizeBio(data.bio)
  }

  let sanitizedBioPublique: string | null | undefined = data.bioPublique
  if (data.bioPublique !== undefined) {
    sanitizedBioPublique = sanitizeBio(data.bioPublique)
  }

  // ─── champsCustom validation ───────────────────────────────────────
  if (data.champsCustom !== undefined && data.champsCustom !== null) {
    const customCheck = validateCustomFields(data.champsCustom)
    if (!customCheck.valid) {
      return NextResponse.json(
        { error: customCheck.error },
        { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
  }

  // ─── saint slug validation ────────────────────────────────────────
  if (data.photoSaintSlug) {
    const known = SAINTS_BY_SLUG[data.photoSaintSlug]
    if (known) {
      logger.info(
        { userId: user.id, slug: data.photoSaintSlug, op: 'saint.avatar_set' },
        'saint.avatar_set',
      )
    } else {
      logger.warn(
        { userId: user.id, slug: data.photoSaintSlug, op: 'saint.slug_unknown' },
        'saint.slug_unknown',
      )
    }
  }

  // ─── Construction du patch Payload ─────────────────────────────────
  const patchPayload: Record<string, unknown> = {}
  if (data.nom !== undefined) patchPayload.nom = data.nom
  if (sanitizedBio !== undefined) patchPayload.bio = sanitizedBio
  if (sanitizedBioPublique !== undefined) patchPayload.bioPublique = sanitizedBioPublique
  if (data.jobTitle !== undefined) patchPayload.jobTitle = data.jobTitle
  if (data.publicProfile !== undefined) patchPayload.publicProfile = data.publicProfile
  if (data.paroisse !== undefined) patchPayload.paroisse = data.paroisse
  if (data.photoSaintSlug !== undefined) patchPayload.photoSaintSlug = data.photoSaintSlug
  if (data.photoUrl !== undefined) patchPayload.photoUrl = data.photoUrl
  if (data.champsCustom !== undefined) patchPayload.champsCustom = data.champsCustom

  // ─── Idempotence : filtrer les champs réellement modifiés ──────────
  const reallyChanged: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(patchPayload)) {
    const oldValue = (user as unknown as Record<string, unknown>)[key]
    if (JSON.stringify(oldValue) !== JSON.stringify(value)) {
      reallyChanged[key] = value
    }
  }

  if (Object.keys(reallyChanged).length === 0) {
    const profile = serializeProfile(user)
    return NextResponse.json(profile, { headers: { 'Cache-Control': 'private, no-store' } })
  }

  // ─── Save ────────────────────────────────────────────────────────
  try {
    const payload = await getPayload({ config })
    const updated = await payload.update({
      collection: 'utilisateurs',
      id: user.id,
      data: reallyChanged,
      overrideAccess: true,
    })

    const durationMs = Date.now() - start
    const changedFields = Object.keys(reallyChanged)
    logger.info(
      { userId: user.id, changedFields, durationMs, op: 'profile.update' },
      'profile.update',
    )

    // ─── Audit log ─────────────────────────────────────────────────
    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')
    const userAgent = request.headers.get('user-agent')?.slice(0, 200) ?? ''
    const diff: Record<string, unknown> = {}
    for (const key of changedFields) {
      if (key === 'photoUrl') {
        diff[key] = { changed: true }
      } else {
        diff[key] = {
          old: (user as unknown as Record<string, unknown>)[key],
          new: reallyChanged[key],
        }
      }
    }
    await writeAuditLog({
      actorId: user.id,
      action: 'profile.update',
      resourceType: 'utilisateurs',
      resourceId: user.id,
      diff,
      ip: anonymizeIP(ip),
      userAgent,
    })

    // Audit log dédié pour le toggle publicProfile
    if (reallyChanged.publicProfile !== undefined) {
      await writeAuditLog({
        actorId: user.id,
        action: 'profile.public_toggle',
        resourceType: 'utilisateurs',
        resourceId: user.id,
        diff: {
          publicProfile: {
            old: (user as unknown as Record<string, unknown>).publicProfile,
            new: reallyChanged.publicProfile,
          },
        },
        ip: anonymizeIP(ip),
        userAgent,
      })
    }

    const profile = serializeProfile(updated)
    return NextResponse.json(profile, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (err) {
    logger.error(
      {
        op: 'profile.patch',
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
      },
      'profile.patch: erreur sauvegarde',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
