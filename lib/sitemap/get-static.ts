import { STATIC_PAGES } from './config'
import type { UrlEntry } from './build-url-entry'

export function getStaticEntries(buildTime?: string): UrlEntry[] {
  const lastmod = buildTime ?? new Date().toISOString()

  return Object.entries(STATIC_PAGES).map(([path, config]) => ({
    loc: path,
    lastmod,
    changefreq: config.changefreq,
    priority: config.priority,
  }))
}
