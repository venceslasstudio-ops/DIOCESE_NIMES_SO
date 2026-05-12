import { getEnv } from '@/lib/env'
import { buildIndexXml } from '@/lib/sitemap/build-index-xml'
import { buildSitemapResponse, handleSitemapError } from '@/lib/sitemap/handle-sitemap-route'

export const dynamic = 'force-dynamic'

export function GET() {
  const start = Date.now()
  try {
    const env = getEnv()
    const isProd = env.NEXT_PUBLIC_ENVIRONMENT === 'production'

    if (!isProd) {
      const xml =
        '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></sitemapindex>'
      return buildSitemapResponse({ xml, count: 0, durationMs: Date.now() - start })
    }

    const baseUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
    const lastmod = new Date().toISOString()

    const index = buildIndexXml(
      [
        { loc: `${baseUrl}/sitemap-static.xml`, lastmod },
        { loc: `${baseUrl}/sitemap-paroisses.xml`, lastmod },
        { loc: `${baseUrl}/sitemap-annonces.xml`, lastmod },
        { loc: `${baseUrl}/sitemap-homelies.xml`, lastmod },
        { loc: `${baseUrl}/sitemap-evenements.xml`, lastmod },
        { loc: `${baseUrl}/sitemap-groupes.xml`, lastmod },
        { loc: `${baseUrl}/sitemap-equipe.xml`, lastmod },
      ],
      baseUrl,
    )

    return buildSitemapResponse({ xml: index, count: 7, durationMs: Date.now() - start })
  } catch (err) {
    return handleSitemapError('index', err)
  }
}
