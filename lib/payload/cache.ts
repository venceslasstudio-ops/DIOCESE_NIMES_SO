// Convention de tags + helper d'invalidation au-dessus de revalidateTag.
// Pattern : `${collection}` (liste globale) | `${collection}:${slug-or-id}` (détail).
//
// LIMITATION : Next.js `revalidateTag` ne supporte pas les wildcards.
// `revalidateCollection('paroisses')` invalide uniquement le tag bare `paroisses`,
// pas les tags `paroisses:bethleem`, `paroisses:nde`, etc.
// → Les callers DOIVENT utiliser `collectionTags()` (qui retourne les deux tags)
//   sur leurs caches pour que l'invalidation fonctionne.

import { revalidateTag } from 'next/cache'

export const cacheTag = (collection: string, identifier?: string): string =>
  identifier ? `${collection}:${identifier}` : collection

export const collectionTags = (collection: string, identifier?: string): string[] => {
  const tags = [collection]
  if (identifier) tags.push(`${collection}:${identifier}`)
  return tags
}

export function revalidateCollection(collection: string, identifier?: string): void {
  revalidateTag(collection)
  if (identifier) revalidateTag(`${collection}:${identifier}`)
}
