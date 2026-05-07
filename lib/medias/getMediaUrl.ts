import type { Media } from '@/payload-types'

export type MediaSize = 'thumbnail' | 'card' | 'feature' | 'hero' | 'og'

const isImageMime = (mime?: string | null): boolean =>
  !!mime && mime.startsWith('image/')

/**
 * Résout l'URL CDN d'un média Payload.
 *
 * - Image avec `size` demandé : retourne la variante générée par Sharp
 *   (Supabase Storage objet public). Fallback URL principale si size absent.
 * - Audio / PDF : URL directe (les `imageSizes` ne s'appliquent pas).
 * - SVG : URL directe (pas de variante raster — le navigateur scale).
 *
 * Retourne `null` si le média n'a pas d'URL publique (cas drafts ou docs
 * sans upload terminé).
 */
export function getMediaUrl(
  media: Media | null | undefined,
  size?: MediaSize,
): string | null {
  if (!media) return null

  if (size && isImageMime(media.mimeType) && media.mimeType !== 'image/svg+xml') {
    const variant = media.sizes?.[size]
    if (variant?.url) return variant.url
  }

  return media.url ?? null
}

/**
 * Type guard utile côté UI pour brancher un `<img>` vs `<audio>` vs `<a>`.
 */
export function classifyMedia(
  media: Media | null | undefined,
): 'image' | 'audio' | 'pdf' | 'unknown' {
  const mime = media?.mimeType
  if (!mime) return 'unknown'
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('audio/')) return 'audio'
  if (mime === 'application/pdf') return 'pdf'
  return 'unknown'
}
