#!/usr/bin/env tsx

/**
 * Rotation des tokens Meilisearch.
 * 1. Crée un nouveau token admin + search.
 * 2. Affiche les nouvelles valeurs.
 * 3. Attend confirmation avant suppression de l'ancien.
 *
 * Usage:
 *   pnpm tsx scripts/search/rotate-tokens.ts [HOST] [MASTER_KEY]
 */

import { MeiliSearch } from 'meilisearch'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

async function main() {
  const env = getEnv()
  const host = process.argv[2] ?? env.MEILI_HOST ?? 'https://paroisse-nimes-sud-search.fly.dev'
  const masterKey = process.argv[3] ?? process.env.MEILI_MASTER_KEY

  if (!host || !masterKey) {
    console.error('Usage: pnpm tsx scripts/search/rotate-tokens.ts [HOST] [MASTER_KEY]')
    process.exit(1)
  }

  const client = new MeiliSearch({ host, apiKey: masterKey })

  // Lister les clés existantes
  const keys = await client.getKeys()
  const oldSearch = keys.results.find((k) => k.name === 'search-only-public')
  const oldAdmin = keys.results.find((k) => k.name === 'admin-indexing')

  console.log('🔑 Création des nouveaux tokens...')

  const newSearch = await client.createKey({
    name: 'search-only-public',
    description: 'Clé publique pour la recherche (rotated)',
    actions: ['search'],
    indexes: ['*'],
    expiresAt: null,
  })

  const newAdmin = await client.createKey({
    name: 'admin-indexing',
    description: 'Clé serveur pour indexation (rotated)',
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

  console.log('\n✅ Nouveaux tokens créés')
  console.log(`   MEILI_SEARCH_KEY=${newSearch.key}`)
  console.log(`   MEILI_ADMIN_KEY=${newAdmin.key}`)

  console.log("\n⚠️  Mettez à jour vos variables d'environnement (Cloudflare / .env.local)")
  console.log('   Puis testez que tout fonctionne.')
  console.log('\n➡️  Une fois validé, supprimez les anciens tokens :')

  if (oldSearch) {
    console.log(
      `   fly ssh console --app paroisse-nimes-sud-search -- curl -X DELETE http://localhost:7700/keys/${oldSearch.uid} -H "Authorization: Bearer ${masterKey}"`,
    )
  }
  if (oldAdmin) {
    console.log(
      `   fly ssh console --app paroisse-nimes-sud-search -- curl -X DELETE http://localhost:7700/keys/${oldAdmin.uid} -H "Authorization: Bearer ${masterKey}"`,
    )
  }

  console.log('\n   (ou utilisez await client.deleteKey(uid) dans un REPL Node.js)')
}

main().catch((err: unknown) => {
  logger.error({ err }, 'scripts.search.rotate.error')
  console.error(err)
  process.exit(1)
})
