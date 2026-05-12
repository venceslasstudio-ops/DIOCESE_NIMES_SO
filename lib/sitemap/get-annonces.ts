import { unstable_cache } from 'next/cache'
import { getPayload } from '../payload/getPayloadHMR'
import type { UrlEntry } from './build-url-entry'
import { getAnnoncePriority } from './config'

async function fetchPublishedAnnonces() {
  const payload = await getPayload()

  const result = await payload.find({
    collection: 'annonces',
    where: {
      and: [{ statut: { equals: 'published' } }, { _status: { equals: 'published' } }],
    },
    select: {
      slug: true,
      updatedAt: true,
      publishedAt: true,
    },
    limit: 5000,
    overrideAccess: false,
  })

  const entries: { slug: string; updatedAt: string; publishedAt: string | null | undefined }[] = []
  for (const d of result.docs) {
    if (typeof d.slug !== 'string' || d.slug.length === 0) continue
    entries.push({ slug: d.slug, updatedAt: d.updatedAt, publishedAt: d.publishedAt })
  }
  return entries
}

const cachedFetch = unstable_cache(fetchPublishedAnnonces, ['sitemap-annonces'], {
  tags: ['sitemap:annonces'],
  revalidate: 1800,
})

export async function getAllPublishedAnnoncesForSitemap(): Promise<UrlEntry[]> {
  const entries = await cachedFetch()

  return entries.map((e) => ({
    loc: `/communaute/annonces/${e.slug}`,
    lastmod: e.updatedAt,
    changefreq: 'daily',
    priority: getAnnoncePriority(e.publishedAt),
  }))
}
