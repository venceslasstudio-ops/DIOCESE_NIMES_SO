#!/usr/bin/env tsx

/**
 * Script d'initialisation Meilisearch.
 * Crée les tokens search-only et admin, puis initialise les 4 index avec settings.
 *
 * Usage:
 *   pnpm tsx scripts/search/init-meilisearch.ts
 *
 * Pré-requis:
 *   - MEILI_MASTER_KEY dans l'environnement (ou en argument)
 *   - MEILI_HOST (défaut: https://paroisse-nimes-sud-search.fly.dev)
 */

import { MeiliSearch } from 'meilisearch'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { MEILISEARCH_INDEX_SETTINGS } from '@/lib/search/providers/meilisearch-settings'

async function main() {
  const env = getEnv()
  const host = process.argv[2] ?? env.MEILI_HOST ?? 'https://paroisse-nimes-sud-search.fly.dev'
  const masterKey = process.argv[3] ?? process.env.MEILI_MASTER_KEY

  if (!host || !masterKey) {
    console.error('Usage: pnpm tsx scripts/search/init-meilisearch.ts [HOST] [MASTER_KEY]')
    console.error('Ou définir MEILI_HOST et MEILI_MASTER_KEY dans .env')
    process.exit(1)
  }

  const client = new MeiliSearch({ host, apiKey: masterKey })

  // ─── Healthcheck ─────────────────────────────────────────────────────────
  const health = await client.health()
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (health.status !== 'available') {
    console.error('Meilisearch non disponible:', health)
    process.exit(1)
  }
  console.log('✅ Meilisearch up —', host)

  // ─── Créer token search-only ─────────────────────────────────────────────
  console.log('\n🔑 Création token SEARCH-ONLY...')
  const searchKey = await client.createKey({
    name: 'search-only-public',
    description: 'Clé publique pour la recherche côté client / server',
    actions: ['search'],
    indexes: ['*'],
    expiresAt: null,
  })
  console.log(`   UID :`, searchKey.uid)
  console.log(`   KEY :`, searchKey.key)

  // ─── Créer token admin (indexation) ──────────────────────────────────────
  console.log('\n🔑 Création token ADMIN (indexation)...')
  const adminKey = await client.createKey({
    name: 'admin-indexing',
    description: "Clé serveur pour l'indexation et la gestion des index",
    actions: [
      'documents.add',
      'documents.delete',
      'documents.get',
      'indexes.create',
      'indexes.update',
      'settings.update',
      'tasks.get',
    ],
    indexes: ['annonces', 'homelies', 'evenements', 'groupes'],
    expiresAt: null,
  })
  console.log('   UID :', adminKey.uid)
  console.log('   KEY :', adminKey.key)

  // ─── Initialiser les index ───────────────────────────────────────────────
  console.log('\n📚 Initialisation des index...')
  for (const [indexName, config] of Object.entries(MEILISEARCH_INDEX_SETTINGS)) {
    try {
      await client.createIndex(indexName, { primaryKey: 'id' })
      console.log(`   Index "${indexName}" créé`)
    } catch (err: unknown) {
      const e = err as { code?: string }
      if (e.code === 'index_already_exists') {
        console.log(`   Index "${indexName}" existe déjà`)
      } else {
        console.warn(`   ⚠️ Erreur création index "${indexName}":`, err)
      }
    }
    const index = client.index(indexName)
    await index.updateSettings(config.settings)
    console.log(`   Settings "${indexName}" mis à jour`)
  }

  // ─── Récap ───────────────────────────────────────────────────────────────
  console.log('\n────────────────────────────────────────')
  console.log('✅ Initialisation terminée')
  console.log('\n➡️  Copiez les variables ci-dessous dans vos secrets :')
  console.log(`   MEILI_HOST=${host}`)
  console.log(`   MEILI_SEARCH_KEY=${searchKey.key}`)
  console.log(`   MEILI_ADMIN_KEY=${adminKey.key}`)
  console.log('\n➡️  Stockez le MASTER_KEY dans 1Password (NE PAS mettre dans .env du repo)')
  console.log(
    `   MEILI_MASTER_KEY=${masterKey.slice(0, 8)}… (longueur ${String(masterKey.length)})`,
  )
  console.log('\n➡️  Pour Fly.io :')
  console.log('   fly secrets set MEILI_MASTER_KEY="…" --app paroisse-nimes-sud-search')
  console.log('   (search/admin keys vont dans Cloudflare Pages / .env.local dev)')
}

main().catch((err: unknown) => {
  logger.error({ err }, 'scripts.search.init.error')
  console.error(err)
  process.exit(1)
})
