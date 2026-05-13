import { extractPlainText } from '@/lib/payload/lexical'
import type { SearchDocument, SearchIndexName } from '../provider'

/**
 * Convertit un contenu Lexical en texte brut pour indexation.
 * Tronqué à 5000 caractères max (perf indexation).
 */
export function lexicalToSearchBody(content: unknown): string {
  const text = extractPlainText(content as Parameters<typeof extractPlainText>[0])
  return sanitizeSearchBody(text)
}

/**
 * Strip HTML, escape control chars, tronque à 5000 chars max.
 */
export function sanitizeSearchBody(text: string): string {
  // Strip HTML tags
  const plain = text.replace(/<[^>]+>/g, ' ')
  // Escape control chars (sauf \n, \t, \r)
  const cleaned = plain.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, ' ')
  // Truncate
  return cleaned.slice(0, 5000).trim()
}

/**
 * Résout le slug d'une paroisse depuis une relation Payload.
 * Accepte : { id, slug } | number (id)
 */
export function resolveParoisseSlug(paroisse: unknown): string | undefined {
  if (!paroisse) return undefined
  if (typeof paroisse === 'object') {
    const p = paroisse as { slug?: string; id?: string | number }
    if (typeof p.slug === 'string') return p.slug
  }
  return undefined
}

/**
 * Timestamp depuis un champ date Payload (ISO string).
 */
export function dateToTimestamp(date: string | Date | null | undefined): number {
  if (!date) return 0
  const d = typeof date === 'string' ? new Date(date) : date
  return isNaN(d.getTime()) ? 0 : d.getTime()
}

/**
 * Construit un SearchDocument partagé.
 */
export function buildSearchDoc(opts: {
  id: string | number
  indexName: SearchIndexName
  title: string
  body: string
  url: string
  publishedAt: number
  paroisseSlug?: string
  categorie?: string
  tags?: string[]
  extra?: Record<string, unknown>
}): SearchDocument {
  return {
    id: String(opts.id),
    indexName: opts.indexName,
    title: opts.title.slice(0, 200),
    body: sanitizeSearchBody(opts.body),
    url: opts.url,
    publishedAt: opts.publishedAt,
    ...(opts.paroisseSlug ? { paroisseSlug: opts.paroisseSlug } : {}),
    ...(opts.categorie ? { categorie: opts.categorie } : {}),
    ...(opts.tags && opts.tags.length > 0 ? { tags: opts.tags } : {}),
    ...(opts.extra ? { extra: opts.extra } : {}),
  }
}
