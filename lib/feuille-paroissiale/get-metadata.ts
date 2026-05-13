/**
 * Récupère les métadonnées d'une feuille paroissiale via HEAD sur Supabase Storage.
 * Utilisé côté server (SSR) pour afficher taille et date de génération
 * sans charger le PDF entier.
 *
 * Story 8.3 — endpoint + UI
 */

import { getEnv } from '@/lib/env'
import { getWeekIsoLabel } from './week'

export interface FeuilleMetadata {
  weekIso: string
  byteSize?: number
  lastModified?: string
  etag?: string
  exists: boolean
}

export async function getFeuilleMetadata(
  paroisseSlug: string,
  week?: string,
): Promise<FeuilleMetadata> {
  const weekIso = week ?? getWeekIsoLabel(new Date())

  const env = getEnv()
  const supabaseUrl = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL
  const bucket = env.S3_BUCKET_FEUILLES

  if (!supabaseUrl) {
    return { weekIso, exists: false }
  }

  const base = supabaseUrl.replace(/\/$/, '')
  const publicUrl = `${base}/storage/v1/object/public/${bucket}/feuilles/${paroisseSlug}/${weekIso}.pdf`

  try {
    const res = await fetch(publicUrl, { method: 'HEAD' })

    if (res.status === 404) {
      return { weekIso, exists: false }
    }

    if (!res.ok) {
      return { weekIso, exists: false }
    }

    const contentLength = res.headers.get('content-length')
    const lastModified = res.headers.get('last-modified')
    const etag = res.headers.get('etag')

    return {
      weekIso,
      exists: true,
      byteSize: contentLength ? parseInt(contentLength, 10) : undefined,
      lastModified: lastModified ?? undefined,
      etag: etag ?? undefined,
    }
  } catch {
    return { weekIso, exists: false }
  }
}
