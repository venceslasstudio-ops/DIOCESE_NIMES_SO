import slugify from 'slugify'
import type { CollectionBeforeValidateHook } from 'payload'

export const autoSlugPetiteAnnonce: CollectionBeforeValidateHook = async ({
  data,
  req,
  operation,
}) => {
  const titre = data?.titre as string | undefined

  if (!titre || (operation === 'update' && data?.slug)) return data

  const base = slugify(titre, { locale: 'fr', lower: true, strict: true })

  let slug = base
  let counter = 1
  const MAX_ITERATIONS = 20

  let found = false
  while (counter <= MAX_ITERATIONS) {
    const existing = await req.payload.find({
      collection: 'petites-annonces',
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

  if (!found) {
    slug = `${base}-${Date.now().toString(36)}`
  }

  return { ...data, slug }
}
