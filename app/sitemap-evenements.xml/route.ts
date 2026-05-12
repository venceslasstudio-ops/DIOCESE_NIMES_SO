import { getEnv } from '@/lib/env'
import { buildSitemapXml } from '@/lib/sitemap/build-sitemap-xml'
import { buildSitemapResponse, handleSitemapError } from '@/lib/sitemap/handle-sitemap-route'
import { getAllPublicEvenementsForSitemap } from '@/lib/sitemap/get-evenements'

export const dynamic = 'force-dynamic'

export async function GET() {
  const start = Date.now()
  try {
    const env = getEnv()
    const isProd = env.NEXT_PUBLIC_ENVIRONMENT === 'production'

    if (!isProd) {
      const xml =
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>'
      return buildSitemapResponse({ xml, count: 0, durationMs: Date.now() - start })
    }

    const baseUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
    const entries = await getAllPublicEvenementsForSitemap()

    const xml = buildSitemapXml(
      entries.map((e) => ({
        ...e,
        loc: `${baseUrl}${e.loc}`,
      })),
    )

    return buildSitemapResponse({ xml, count: entries.length, durationMs: Date.now() - start })
  } catch (err) {
    return handleSitemapError('evenements', err)
  }
}
