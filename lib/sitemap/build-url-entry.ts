import type { Changefreq } from './config'

export interface UrlEntry {
  loc: string
  lastmod?: string
  changefreq?: Changefreq
  priority?: number
}

/**
 * Échappe les caractères spéciaux XML selon la spec sitemap 0.9.
 */
export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&apos;')
    .replace(/"/g, '&quot;')
}

/**
 * Retire les caractères de contrôle ASCII < 0x20 (hors tab, LF, CR).
 */
export function sanitizeForXml(str: string): string {
  return str.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
}

export function buildUrlEntry(entry: UrlEntry): string {
  const loc = escapeXml(sanitizeForXml(entry.loc))
  let xml = `  <url>\n    <loc>${loc}</loc>\n`

  if (entry.lastmod) {
    xml += `    <lastmod>${escapeXml(sanitizeForXml(entry.lastmod))}</lastmod>\n`
  }

  if (entry.changefreq) {
    xml += `    <changefreq>${entry.changefreq}</changefreq>\n`
  }

  if (entry.priority !== undefined) {
    xml += `    <priority>${entry.priority.toFixed(1)}</priority>\n`
  }

  xml += '  </url>'
  return xml
}
