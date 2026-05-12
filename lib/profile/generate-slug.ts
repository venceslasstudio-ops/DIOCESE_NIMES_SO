import slugify from 'slugify'

/**
 * Génère un slug kebab-case ASCII unique à partir d'un nom complet.
 * Vérifie les collisions via `findExisting`.
 * Si collision : suffixe numérique (-2, -3...).
 */
export async function generateSlug(
  nom: string,
  findExisting: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = slugify(nom, { lower: true, strict: true, trim: true })
  let slug = base
  let counter = 1
  const MAX_ITERATIONS = 20

  while (counter <= MAX_ITERATIONS) {
    const exists = await findExisting(slug)
    if (!exists) return slug
    counter += 1
    slug = `${base}-${String(counter)}`
  }

  // Fallback ultra-rare : timestamp base36
  return `${base}-${Date.now().toString(36)}`
}
