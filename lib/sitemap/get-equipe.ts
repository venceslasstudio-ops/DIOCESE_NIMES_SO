import { unstable_cache } from 'next/cache'
import { getPayload } from '../payload/getPayloadHMR'
import type { UrlEntry } from './build-url-entry'
import { EQUIPE_CONFIG } from './config'

async function fetchPublicEap() {
  const payload = await getPayload()

  const result = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [
        { publicProfile: { equals: true } },
        { archived: { equals: false } },
        { slug: { exists: true } },
      ],
    },
    select: {
      slug: true,
      updatedAt: true,
      suspendedUntil: true,
    },
    limit: 500,
    overrideAccess: true,
  })

  const now = Date.now()

  const entries: { slug: string; updatedAt: string }[] = []
  for (const d of result.docs) {
    if (typeof d.slug !== 'string' || d.slug.length === 0) continue
    const suspended = d.suspendedUntil
    if (typeof suspended === 'string' && new Date(suspended).getTime() > now) continue
    entries.push({ slug: d.slug, updatedAt: d.updatedAt })
  }
  return entries
}

const cachedFetch = unstable_cache(fetchPublicEap, ['sitemap-equipe'], {
  tags: ['sitemap:equipe'],
  revalidate: 1800,
})

export async function getAllPublicEapForSitemap(): Promise<UrlEntry[]> {
  const entries = await cachedFetch()

  return entries.map((e) => ({
    loc: `/equipe/${e.slug}`,
    lastmod: e.updatedAt,
    changefreq: EQUIPE_CONFIG.changefreq,
    priority: EQUIPE_CONFIG.priority,
  }))
}
