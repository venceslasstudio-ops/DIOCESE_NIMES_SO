import { unstable_cache } from 'next/cache'
import { getPayload } from '../payload/getPayloadHMR'
import type { UrlEntry } from './build-url-entry'
import { PAROISSE_CONFIG } from './config'

async function fetchParoisses() {
  const payload = await getPayload()

  const result = await payload.find({
    collection: 'paroisses',
    select: {
      slug: true,
      updatedAt: true,
    },
    limit: 50,
    overrideAccess: false,
  })

  const entries: { slug: string; updatedAt: string }[] = []
  for (const d of result.docs) {
    if (typeof d.slug !== 'string' || d.slug.length === 0) continue
    entries.push({ slug: d.slug, updatedAt: d.updatedAt })
  }
  return entries
}

const cachedFetch = unstable_cache(fetchParoisses, ['sitemap-paroisses'], {
  tags: ['sitemap:paroisses'],
  revalidate: 1800,
})

export async function getAllParoissesForSitemap(): Promise<UrlEntry[]> {
  const entries = await cachedFetch()

  return entries.map((e) => ({
    loc: `/paroisses/${e.slug}`,
    lastmod: e.updatedAt,
    changefreq: PAROISSE_CONFIG.changefreq,
    priority: PAROISSE_CONFIG.priority,
  }))
}
