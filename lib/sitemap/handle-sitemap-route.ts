import { logger } from '../logger'

export interface SitemapRouteResult {
  xml: string
  count: number
  durationMs: number
}

export function handleSitemapError(type: string, err: unknown): Response {
  const error = err instanceof Error ? err.message : String(err)
  logger.warn({ type, error }, 'sitemap.failed')
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
    {
      status: 500,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  )
}

export function buildSitemapResponse(result: SitemapRouteResult): Response {
  logger.debug(
    {
      type: result.xml.includes('sitemapindex') ? 'index' : 'urlset',
      count: result.count,
      durationMs: result.durationMs,
    },
    'sitemap.generated',
  )
  return new Response(result.xml, {
    status: 200,
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      'Content-Type': 'application/xml; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
