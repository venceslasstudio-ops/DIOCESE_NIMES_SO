import { unstable_cache } from 'next/cache'
import { subMonths } from 'date-fns'
import { getPayload } from '../payload/getPayloadHMR'
import type { UrlEntry } from './build-url-entry'
import { getEvenementPriority } from './config'

async function fetchPublicEvenements() {
  const payload = await getPayload()
  const cutoff = subMonths(new Date(), 12).toISOString()

  const result = await payload.find({
    collection: 'evenements',
    where: {
      and: [
        { statut: { equals: 'published' } },
        { dateDebut: { greater_than_equal: cutoff } },
        { categorie: { not_equals: 'privee' } },
      ],
    },
    select: {
      slug: true,
      updatedAt: true,
      dateDebut: true,
    },
    limit: 5000,
    overrideAccess: false,
  })

  const entries: { slug: string; updatedAt: string; dateDebut: string }[] = []
  for (const d of result.docs) {
    if (typeof d.slug !== 'string' || d.slug.length === 0) continue
    entries.push({ slug: d.slug, updatedAt: d.updatedAt, dateDebut: d.dateDebut })
  }
  return entries
}

const cachedFetch = unstable_cache(fetchPublicEvenements, ['sitemap-evenements'], {
  tags: ['sitemap:evenements'],
  revalidate: 1800,
})

export async function getAllPublicEvenementsForSitemap(): Promise<UrlEntry[]> {
  const entries = await cachedFetch()

  return entries.map((e) => ({
    loc: `/communaute/calendrier/${e.slug}`,
    lastmod: e.updatedAt,
    changefreq: 'monthly',
    priority: getEvenementPriority(e.dateDebut),
  }))
}
