import slugify from 'slugify'
import type { CollectionBeforeValidateHook } from 'payload'

export const autoSlug: CollectionBeforeValidateHook = async ({ data, req, operation }) => {
  const titre = data?.titre as string | undefined

  // On ne régénère pas le slug à l'update si slug déjà présent
  if (!titre || (operation === 'update' && data?.slug)) return data

  const base = slugify(titre, { locale: 'fr', lower: true, strict: true })

  // Vérification unicité avec compteur suffixe (max 20 itérations)
  let slug = base
  let counter = 1
  const MAX_ITERATIONS = 20

  let found = false
  while (counter <= MAX_ITERATIONS) {
    const existing = await req.payload.find({
      collection: 'annonces',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    if (existing.totalDocs === 0) {
      found = true
      break
    }

    counter += 1
    slug = `${base}-${String(counter)}`
  }

  // Toutes les itérations épuisées sans slug unique → suffixe timestamp base36
  if (!found) {
    slug = `${base}-${Date.now().toString(36)}`
  }

  return { ...data, slug }
}
