import { unstable_cache } from 'next/cache'
import { getPayload } from '../payload/getPayloadHMR'
import type { UrlEntry } from './build-url-entry'
import { GROUPE_CONFIG } from './config'

async function fetchPublicGroupes() {
  const payload = await getPayload()

  const result = await payload.find({
    collection: 'groupes',
    where: {
      and: [{ statut: { equals: 'published' } }, { actif: { equals: true } }],
    },
    select: {
      slug: true,
      updatedAt: true,
    },
    limit: 5000,
    overrideAccess: false,
  })

  const entries: { slug: string; updatedAt: string }[] = []
  for (const d of result.docs) {
    if (typeof d.slug !== 'string' || d.slug.length === 0) continue
    entries.push({ slug: d.slug, updatedAt: d.updatedAt })
  }
  return entries
}

const cachedFetch = unstable_cache(fetchPublicGroupes, ['sitemap-groupes'], {
  tags: ['sitemap:groupes'],
  revalidate: 1800,
})

export async function getAllPublicGroupesForSitemap(): Promise<UrlEntry[]> {
  const entries = await cachedFetch()

  return entries.map((e) => ({
    loc: `/communaute/groupes/${e.slug}`,
    lastmod: e.updatedAt,
    changefreq: GROUPE_CONFIG.changefreq,
    priority: GROUPE_CONFIG.priority,
  }))
}
