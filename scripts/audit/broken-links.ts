#!/usr/bin/env tsx
/**
 * Crawl du site post-bascule — story 9.6 (AC-13)
 * Détecte les liens internes cassés (404) et les URLs non-canoniques.
 *
 * Usage :
 *   npx tsx scripts/audit/broken-links.ts https://nimes-sud.catholique.fr
 *   # Sortie JSON : scripts/audit/broken-links-report.json
 */

import { writeFile } from 'fs/promises'

import { logger } from '@/lib/logger'

const BASE_URL = process.argv[2] ?? 'https://nimes-sud.catholique.fr'
const REPORT_PATH = 'scripts/audit/broken-links-report.json'

interface LinkReport {
  url: string
  status: number
  referer: string
  type: 'internal' | 'external' | 'canonical-issue'
}

interface AuditResult {
  baseUrl: string
  crawled: number
  broken: LinkReport[]
  nonCanonical: LinkReport[]
  checkedAt: string
}

const visited = new Set<string>()
const toVisit = new Set<string>([BASE_URL])
const broken: LinkReport[] = []
const nonCanonical: LinkReport[] = []

const INTERNAL_PREFIXES = [
  '/',
  'https://nimes-sud.catholique.fr',
  'https://www.nimes-sud.catholique.fr',
]
const EXTERNAL_PROTOCOLS = ['http://', 'https://', 'mailto:', 'tel:']

function isInternal(url: string): boolean {
  if (url.startsWith('/')) return true
  return INTERNAL_PREFIXES.some((p) => url.startsWith(p))
}

function normalizeUrl(url: string): string | null {
  if (url.startsWith('mailto:') || url.startsWith('tel:') || url.startsWith('#')) return null
  if (url.startsWith('/')) return `${BASE_URL}${url}`
  if (url.startsWith(BASE_URL)) return url
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return null
}

async function crawlPage(url: string) {
  if (visited.has(url)) return
  visited.add(url)

  try {
    const res = await fetch(url, {
      headers: { Accept: 'text/html' },
      signal: AbortSignal.timeout(15_000),
    })

    if (res.status === 404 || res.status >= 500) {
      broken.push({ url, status: res.status, referer: 'root', type: 'internal' })
      logger.warn({ url, status: res.status }, 'broken-links.broken-page')
      return
    }

    // Détection non-canonique : pages.dev encore référencé
    if (url.includes('.pages.dev')) {
      nonCanonical.push({ url, status: res.status, referer: 'root', type: 'canonical-issue' })
    }

    if (!res.headers.get('content-type')?.includes('text/html')) return

    const html = await res.text()
    const linkMatches = html.matchAll(/href="([^"]+)"/g)
    for (const match of linkMatches) {
      const href = match[1]
      if (!href) continue
      const absolute = normalizeUrl(href)
      if (!absolute) continue

      if (isInternal(absolute)) {
        if (!visited.has(absolute) && !toVisit.has(absolute)) {
          toVisit.add(absolute)
        }
      }
    }
  } catch (err) {
    broken.push({ url, status: 0, referer: 'root', type: 'internal' })
    logger.error({ url, err: (err as Error).message }, 'broken-links.fetch-error')
  }
}

async function main() {
  logger.info({ baseUrl: BASE_URL }, 'broken-links.start')

  while (toVisit.size > 0) {
    const batch = Array.from(toVisit).slice(0, 5)
    batch.forEach((u) => toVisit.delete(u))
    await Promise.all(batch.map((u) => crawlPage(u)))
  }

  const result: AuditResult = {
    baseUrl: BASE_URL,
    crawled: visited.size,
    broken,
    nonCanonical,
    checkedAt: new Date().toISOString(),
  }

  await writeFile(REPORT_PATH, JSON.stringify(result, null, 2))

  logger.info(
    {
      crawled: visited.size,
      broken: broken.length,
      nonCanonical: nonCanonical.length,
      report: REPORT_PATH,
    },
    'broken-links.done',
  )

  if (broken.length > 0 || nonCanonical.length > 0) {
    process.exit(1)
  }
}

main().catch((err) => {
  logger.error({ err: (err as Error).message }, 'broken-links.fatal')
  process.exit(1)
})
