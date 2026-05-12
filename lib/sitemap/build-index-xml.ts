import { escapeXml, sanitizeForXml } from './build-url-entry'

export interface SitemapIndexEntry {
  loc: string
  lastmod?: string
}

export function buildIndexXml(entries: SitemapIndexEntry[], baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '')

  const header = '<?xml version="1.0" encoding="UTF-8"?>'
  const open = '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  const close = '</sitemapindex>'

  const body = entries
    .map((e) => {
      const locRaw = e.loc.startsWith('http') ? e.loc : `${cleanBase}${e.loc}`
      const loc = escapeXml(sanitizeForXml(locRaw))
      let xml = '  <sitemap>\n'
      xml += `    <loc>${loc}</loc>\n`
      if (e.lastmod) {
        xml += `    <lastmod>${escapeXml(sanitizeForXml(e.lastmod))}</lastmod>\n`
      }
      xml += '  </sitemap>'
      return xml
    })
    .join('\n')

  if (entries.length === 0) {
    return `${header}\n${open}\n${close}`
  }

  return [header, open, body, close].join('\n')
}
