import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

type ContentKind = 'annonces' | 'homelies' | 'evenements' | 'groupes' | 'utilisateurs'

interface RevalidateOptions {
  kind: ContentKind
  /** Tags supplémentaires invalidés à chaque mutation (sitemap, listings globaux, ...). */
  globalTags?: readonly string[]
  /** Préfixes de tags scoped par paroisse, ex: ['annonces:published', 'annonces:paroisse']. */
  paroisseScopedPrefixes?: readonly string[]
}

function extractSlug(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const slug = (value as Record<string, unknown>).slug
    if (typeof slug === 'string') return slug
  }
  return null
}

function getParoisseSlugs(doc: unknown): string[] {
  if (!doc || typeof doc !== 'object') return []
  const record = doc as Record<string, unknown>
  const out = new Set<string>()
  const singular = extractSlug(record.paroisse)
  if (singular) out.add(singular)
  const plural = record.paroisses
  if (Array.isArray(plural)) {
    for (const entry of plural) {
      const slug = extractSlug(entry)
      if (slug) out.add(slug)
    }
  }
  return [...out]
}

/**
 * Factory de hook `afterChange` qui invalide les tags Next.js consommés par
 * les pages publiques (home feed, sitemap, pages paroisse, trombinoscope).
 *
 * Why: les helpers `unstable_cache` (lib/home, lib/sitemap, lib/paroisses,
 * lib/equipe) déclarent des tags mais aucun hook Payload ne les invalidait —
 * conséquence : contenu publié non visible jusqu'à expiration TTL (1h).
 */
export function makeRevalidateAfterChange(options: RevalidateOptions): CollectionAfterChangeHook {
  return async ({ doc, previousDoc }) => {
    try {
      const { revalidateTag } = await import('next/cache')
      const tags = new Set<string>(options.globalTags ?? [])
      const slugs = new Set<string>([...getParoisseSlugs(doc), ...getParoisseSlugs(previousDoc)])
      for (const prefix of options.paroisseScopedPrefixes ?? []) {
        for (const slug of slugs) tags.add(`${prefix}:${slug}`)
      }
      for (const tag of tags) revalidateTag(tag)
    } catch {
      // Pas en environnement Next (test, script CLI) — ignore.
    }
  }
}

export function makeRevalidateAfterDelete(options: RevalidateOptions): CollectionAfterDeleteHook {
  return async ({ doc }) => {
    try {
      const { revalidateTag } = await import('next/cache')
      const tags = new Set<string>(options.globalTags ?? [])
      for (const slug of getParoisseSlugs(doc)) {
        for (const prefix of options.paroisseScopedPrefixes ?? []) {
          tags.add(`${prefix}:${slug}`)
        }
      }
      for (const tag of tags) revalidateTag(tag)
    } catch {
      // Idem.
    }
  }
}
