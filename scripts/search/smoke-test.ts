#!/usr/bin/env tsx

/**
 * Smoke test search — 10 requêtes connues pour vérifier que Meilisearch répond.
 *
 * Usage:
 *   SEARCH_PROVIDER=meilisearch pnpm tsx scripts/search/smoke-test.ts
 */

import { getSearchProvider } from '@/lib/search/providers/get-provider'

/**
 * Requêtes de smoke test. expectedMinHits=0 car ce test peut être lancé
 * sur un index vide (fresh deploy, preview). Il vérifie principalement
 * que le provider répond sans erreur et que la latence est acceptable.
 */
const TEST_QUERIES = [
  { q: 'messe', expectedMinHits: 0 },
  { q: 'église', expectedMinHits: 0 },
  { q: 'baptême', expectedMinHits: 0 },
  { q: 'mariage', expectedMinHits: 0 },
  { q: 'catéchisme', expectedMinHits: 0 },
  { q: 'homélie', expectedMinHits: 0 },
  { q: 'prière', expectedMinHits: 0 },
  { q: 'paroisse', expectedMinHits: 0 },
  { q: 'eucharistie', expectedMinHits: 0 },
  { q: 'groupe', expectedMinHits: 0 },
]

async function main() {
  const provider = getSearchProvider()
  console.log(`🔍 Provider: ${provider.name}`)

  const health = await provider.healthCheck()
  console.log(`❤️  Health: ${health.ok ? 'OK' : 'DEGRADED'} (${String(health.latencyMs)}ms)`)

  if (!health.ok) {
    console.error('Healthcheck failed — aborting smoke test')
    process.exit(1)
  }

  let passed = 0
  let failed = 0
  const MAX_LATENCY_MS = 500

  for (const t of TEST_QUERIES) {
    const result = await provider.search({ q: t.q, limit: 5 })
    const hitsOk = result.totalHits >= t.expectedMinHits
    const latencyOk = result.processingTimeMs <= MAX_LATENCY_MS
    const ok = hitsOk && latencyOk
    if (ok) {
      console.log(
        `✅ "${t.q}" — ${String(result.totalHits)} hits (${String(result.processingTimeMs)}ms)`,
      )
      passed++
    } else {
      if (!hitsOk) {
        console.log(
          `⚠️  "${t.q}" — ${String(result.totalHits)} hits (expected >= ${String(t.expectedMinHits)})`,
        )
      }
      if (!latencyOk) {
        console.log(
          `⚠️  "${t.q}" — trop lent : ${String(result.processingTimeMs)}ms (max ${String(MAX_LATENCY_MS)}ms)`,
        )
      }
      failed++
    }
  }

  console.log(
    `\n📊 ${String(passed)}/${String(TEST_QUERIES.length)} passed, ${String(failed)} failed`,
  )
  if (failed > 0) process.exit(1)
}

main().catch((err: unknown) => {
  console.error(err)
  process.exit(1)
})
