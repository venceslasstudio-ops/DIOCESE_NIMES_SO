/**
 * Helper d'upload vers Supabase Storage via l'API S3-compatible.
 *
 * Réutilise les credentials configurés pour Payload (story 1.8).
 * Le bucket `feuilles-paroissiales` doit être créé manuellement
 * (public read, service_role write).
 */

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export interface UploadResult {
  ok: boolean
  storageKey: string
  error?: string
}

/**
 * Upload un buffer vers Supabase Storage.
 *
 * @param key        Chemin complet dans le bucket (ex: feuilles/bethleem/2026-W20.pdf)
 * @param buffer     Données binaires du fichier
 * @param contentType MIME type (ex: application/pdf)
 * @param metadata   Métadonnées HTTP (Cache-Control, Content-Disposition...)
 */
export async function uploadToSupabaseStorage(
  key: string,
  buffer: Buffer,
  contentType: string,
  metadata?: {
    cacheControl?: string
    contentDisposition?: string
  },
): Promise<UploadResult> {
  const env = getEnv()
  const bucket = env.S3_BUCKET_FEUILLES

  const supabaseUrl = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL
  const secret = env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !secret) {
    return { ok: false, storageKey: key, error: 'Missing Supabase URL or secret key' }
  }

  const storageUrl = `${supabaseUrl}/storage/v1/object/${bucket}/${key}`

  try {
    const res = await fetch(storageUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': contentType,
        ...(metadata?.cacheControl ? { 'Cache-Control': metadata.cacheControl } : {}),
        ...(metadata?.contentDisposition
          ? { 'Content-Disposition': metadata.contentDisposition }
          : {}),
        'x-upsert': 'true',
      },
      body: new Uint8Array(buffer),
    })

    if (!res.ok) {
      const body = await res.text().catch(() => '')
      logger.error({ key, status: res.status, body }, 'supabase.upload.error')
      return { ok: false, storageKey: key, error: `HTTP ${String(res.status)}: ${body}` }
    }

    logger.info({ key, byteSize: buffer.byteLength }, 'supabase.upload.success')
    return { ok: true, storageKey: key }
  } catch (err) {
    logger.error({ key, err }, 'supabase.upload.exception')
    return { ok: false, storageKey: key, error: err instanceof Error ? err.message : String(err) }
  }
}
