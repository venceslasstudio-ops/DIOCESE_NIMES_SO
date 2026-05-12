import { buildUrlEntry, type UrlEntry } from './build-url-entry'

export function buildSitemapXml(entries: UrlEntry[]): string {
  const header = '<?xml version="1.0" encoding="UTF-8"?>'
  const open = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  const close = '</urlset>'

  const body = entries.map(buildUrlEntry).join('\n')

  if (entries.length === 0) {
    return `${header}\n${open}\n${close}`
  }

  return [header, open, body, close].join('\n')
}
