import { unstable_cache } from 'next/cache'
import { getPayload } from '../payload/getPayloadHMR'
import type { UrlEntry } from './build-url-entry'
import { getHomeliePriority } from './config'

async function fetchPublishedHomelies() {
  const payload = await getPayload()

  const result = await payload.find({
    collection: 'homelies',
    where: {
      _status: { equals: 'published' },
    },
    select: {
      slug: true,
      updatedAt: true,
      date: true,
    },
    limit: 5000,
    overrideAccess: false,
  })

  const entries: { slug: string; updatedAt: string; date: string }[] = []
  for (const d of result.docs) {
    if (typeof d.slug !== 'string' || d.slug.length === 0) continue
    entries.push({ slug: d.slug, updatedAt: d.updatedAt, date: d.date })
  }
  return entries
}

const cachedFetch = unstable_cache(fetchPublishedHomelies, ['sitemap-homelies'], {
  tags: ['sitemap:homelies'],
  revalidate: 1800,
})

export async function getAllPublishedHomeliesForSitemap(): Promise<UrlEntry[]> {
  const entries = await cachedFetch()

  return entries.map((e) => ({
    loc: `/prier/homelies/${e.slug}`,
    lastmod: e.updatedAt,
    changefreq: 'monthly',
    priority: getHomeliePriority(e.date),
  }))
}
