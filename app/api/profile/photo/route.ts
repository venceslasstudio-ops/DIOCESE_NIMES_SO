import { type NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'
import { fileTypeFromBuffer } from 'file-type'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'
import { createAdminClient } from '@/lib/supabase/server'
import { getEnv } from '@/lib/env'

export const dynamic = 'force-dynamic'

const RATE_LIMIT = { limit: 5, windowSeconds: 300, prefix: 'profile_photo' }
const MAX_BYTES = 3 * 1024 * 1024
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function getMediasBucket(): string {
  return getEnv().S3_BUCKET_MEDIAS
}

/**
 * POST /api/profile/photo
 * Upload multipart d'une photo de profil.
 * Validation magic bytes → resize 512×512 WebP → Supabase Storage.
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

  // ─── Multipart parsing ───────────────────────────────────────────
  let buffer: Buffer
  try {
    const formData = await request.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Fichier manquant' },
        { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Fichier trop volumineux (max 3 MB)' },
        { status: 413, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    const arr = await file.arrayBuffer()
    buffer = Buffer.from(arr)
  } catch {
    return NextResponse.json(
      { error: 'Données invalides' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // ─── Magic bytes validation ────────────────────────────────────────
  const detected = await fileTypeFromBuffer(buffer)
  if (!detected || !ALLOWED_MIME_TYPES.has(detected.mime)) {
    return NextResponse.json(
      { error: 'Type de fichier non autorisé' },
      { status: 415, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // ─── Resize + convert ──────────────────────────────────────────────
  let resized: Buffer
  let metadata: sharp.Metadata
  try {
    const image = sharp(buffer)
    metadata = await image.metadata()
    if (
      (metadata.width && (metadata.width < 200 || metadata.width > 4000)) ||
      (metadata.height && (metadata.height < 200 || metadata.height > 4000))
    ) {
      return NextResponse.json(
        { error: 'Dimensions invalides (min 200×200, max 4000×4000)' },
        { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    resized = await image
      .resize(512, 512, { fit: 'cover', position: 'center' })
      .webp({ quality: 85 })
      .toBuffer()
  } catch (err) {
    logger.warn(
      {
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
        op: 'profile.photo_upload',
      },
      'profile.photo_upload: sharp error',
    )
    return NextResponse.json(
      { error: 'Image corrompue ou non valide' },
      { status: 422, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  // ─── Upload Supabase Storage ─────────────────────────────────────
  const bucket = getMediasBucket()
  const timestamp = Date.now()
  const path = `users/${String(user.id)}/avatar-${String(timestamp)}.webp`

  try {
    const adminClient = createAdminClient()
    const { error: uploadError } = await adminClient.storage.from(bucket).upload(path, resized, {
      contentType: 'image/webp',
      upsert: false,
    })

    if (uploadError) {
      throw new Error(uploadError.message)
    }

    // Cleanup synchrone : supprimer les anciens avatars du même user.
    // Best-effort — un échec ici ne doit pas bloquer le succès de l'upload.
    try {
      const { data: existing } = await adminClient.storage
        .from(bucket)
        .list(`users/${String(user.id)}`, { limit: 50 })
      if (existing && existing.length > 0) {
        const toDelete = existing
          .filter(
            (f) => f.name.startsWith('avatar-') && f.name !== `avatar-${String(timestamp)}.webp`,
          )
          .map((f) => `users/${String(user.id)}/${f.name}`)
        if (toDelete.length > 0) {
          await adminClient.storage.from(bucket).remove(toDelete)
          logger.info(
            { userId: user.id, removedCount: toDelete.length, op: 'profile.photo_cleanup' },
            'profile.photo_cleanup',
          )
        }
      }
    } catch (cleanupErr) {
      logger.warn(
        {
          userId: user.id,
          err: cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr),
          op: 'profile.photo_cleanup',
        },
        'profile.photo_cleanup: error (non-fatal)',
      )
    }

    const {
      data: { publicUrl },
    } = adminClient.storage.from(bucket).getPublicUrl(path)

    const durationMs = Date.now() - start
    logger.info(
      {
        userId: user.id,
        sizeBytes: resized.length,
        mimeType: 'image/webp',
        durationMs,
        op: 'profile.photo_upload',
        success: true,
      },
      'profile.photo_upload',
    )

    return NextResponse.json(
      { url: publicUrl },
      {
        headers: { 'Cache-Control': 'private, no-store' },
      },
    )
  } catch (err) {
    logger.error(
      {
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
        op: 'profile.photo_upload',
      },
      'profile.photo_upload: upload error',
    )
    return NextResponse.json(
      { error: "Erreur lors de l'upload" },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
