import slugify from 'slugify'
import type { CollectionBeforeValidateHook } from 'payload'
import { format } from 'date-fns'

export const autoSlugHomelie: CollectionBeforeValidateHook = async ({
  data,
  req,
  operation,
  originalDoc,
}) => {
  // On ne régénère pas le slug à l'update si un slug est déjà présent
  if (operation === 'update' && (originalDoc as Record<string, unknown>).slug) return data

  const titre = data?.titre as string | undefined
  const dateStr = data?.date as string | undefined

  if (!titre) return data

  const dateToUse = dateStr ? new Date(dateStr) : new Date()
  const dateFormatted = format(dateToUse, 'yyyy-MM-dd')

  const titleSlug = slugify(titre, { locale: 'fr', lower: true, strict: true })
  const base = `${dateFormatted}-${titleSlug}`

  let slug = base
  let counter = 1
  const MAX_ITERATIONS = 20
  let found = false

  while (counter <= MAX_ITERATIONS) {
    const existing = await req.payload.find({
      collection: 'homelies',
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
