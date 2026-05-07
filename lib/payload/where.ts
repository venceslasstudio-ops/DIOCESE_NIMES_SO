// Helpers de filtres Payload `Where`. Toujours composables via `{ and: [...] }`.

import type { Where } from 'payload'

export const byParoisse = (slug: string): Where => ({
  'paroisses.slug': { in: [slug] },
})

export const byParoisses = (slugs: string[]): Where | undefined => {
  if (slugs.length === 0) return undefined
  return { 'paroisses.slug': { in: slugs } }
}

export const notArchived = (): Where => ({
  archived: { not_equals: true },
})

export const published = (): Where => ({
  _status: { equals: 'published' },
})

export const byAuteur = (userId: string | number): Where => ({
  auteur: { equals: userId },
})

export const byCategorie = (categorie: string): Where => ({
  categorie: { equals: categorie },
})

export const and = (...clauses: Array<Where | undefined>): Where | undefined => {
  const filtered = clauses.filter((c): c is Where => Boolean(c))
  if (filtered.length === 0) return undefined
  return { and: filtered }
}
