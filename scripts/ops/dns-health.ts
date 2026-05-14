#!/usr/bin/env tsx
/**
 * Script de vérification DNS — story 9.6 (AC-12)
 * Vérifie que le CNAME nimes-sud.catholique.fr résout correctement
 * vers paroisse-nimes-sud.pages.dev.
 *
 * Usage :
 *   npx tsx scripts/ops/dns-health.ts
 *   # ou via cron horaire Cloudflare Workers
 */

import { logger } from '@/lib/logger'

const EXPECTED_CNAME = 'paroisse-nimes-sud.pages.dev'
const DOMAIN = 'nimes-sud.catholique.fr'
const RESOLVERS = [
  { name: 'Google', url: 'https://dns.google/resolve?name=' },
  { name: 'Cloudflare', url: 'https://cloudflare-dns.com/dns-query?name=' },
]

interface DnsResponse {
  Status: number
  Answer?: { type: number; data: string; name: string }[]
}

async function checkResolver(name: string, baseUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl}${DOMAIN}&type=CNAME`, {
      headers: { Accept: 'application/dns-json' },
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) {
      logger.warn({ resolver: name, status: res.status }, 'dns-health.resolver-http-error')
      return false
    }
    const data = (await res.json()) as unknown as { Answer?: { type: number; data: string }[] }
    const cname = data.Answer?.find((a) => a.type === 5)?.data
    const ok = cname === EXPECTED_CNAME
    logger.info(
      { resolver: name, cname, expected: EXPECTED_CNAME, ok },
      'dns-health.resolver-checked',
    )
    return ok
  } catch (err) {
    logger.error({ resolver: name, err: (err as Error).message }, 'dns-health.resolver-failed')
    return false
  }
}

async function main() {
  logger.info({ domain: DOMAIN, expected: EXPECTED_CNAME }, 'dns-health.start')

  const results = await Promise.all(RESOLVERS.map((r) => checkResolver(r.name, r.url)))
  const allOk = results.every(Boolean)

  if (allOk) {
    logger.info({ domain: DOMAIN, resolversChecked: RESOLVERS.length }, 'dns-health.ok')
    process.exit(0)
  } else {
    logger.error(
      { domain: DOMAIN, results: RESOLVERS.map((r, i) => ({ name: r.name, ok: results[i] })) },
      'dns-health.mismatch',
    )
    process.exit(1)
  }
}

main()
