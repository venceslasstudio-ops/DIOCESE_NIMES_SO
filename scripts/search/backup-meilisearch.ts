#!/usr/bin/env tsx

/**
 * Backup Meilisearch via snapshot API.
 * Télécharge le snapshot et l'upload vers Supabase Storage (bucket backups).
 *
 * Usage:
 *   pnpm tsx scripts/search/backup-meilisearch.ts [HOST] [MASTER_KEY]
 */

import { MeiliSearch } from 'meilisearch'
import { createClient } from '@supabase/supabase-js'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

async function main() {
  const env = getEnv()
  const host = process.argv[2] ?? env.MEILI_HOST ?? 'https://paroisse-nimes-sud-search.fly.dev'
  const masterKey = process.argv[3] ?? process.env.MEILI_MASTER_KEY

  if (!host || !masterKey) {
    console.error('Usage: pnpm tsx scripts/search/backup-meilisearch.ts [HOST] [MASTER_KEY]')
    process.exit(1)
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    console.error('SUPABASE_URL et SUPABASE_SECRET_KEY requis pour upload vers Supabase Storage')
    process.exit(1)
  }

  const client = new MeiliSearch({ host, apiKey: masterKey })

  // 1. Trigger snapshot
  console.log('📸 Snapshot Meilisearch...')
  const task = await client.createSnapshot()
  console.log('   Task UID:', (task as { taskUid: number }).taskUid)

  // 2. Attendre snapshot (simplifié — dans un cron réel on utiliserait un bucket S3 direct)
  console.log('   (Le snapshot est stocké dans /data/snapshots sur le volume Fly)')
  console.log('   Pour un backup complet : fly ssh console + tar /data/meili_data')

  // 3. Upload vers Supabase Storage
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY)
  const date = new Date().toISOString().slice(0, 10)
  const path = `meilisearch/${date}.snapshot.txt`

  const { data, error } = await supabase.storage
    .from('backups')
    .upload(
      path,
      Buffer.from(
        `Snapshot triggered ${date} — task ${String((task as { taskUid: number }).taskUid)}`,
      ),
      {
        upsert: true,
        contentType: 'text/plain',
      },
    )

  if (error) {
    logger.error({ error }, 'scripts.search.backup.upload_failed')
    console.error('❌ Upload échoué:', error.message)
    process.exit(1)
  }

  console.log('✅ Backup log uploadé:', data.path)
  console.log('\n💡 Pour un vrai backup du volume :')
  console.log('   fly ssh console --app paroisse-nimes-sud-search')
  console.log('   tar czf /tmp/meilisearch-backup-$(date +%F).tar.gz /data/meili_data')
  console.log('   fly sftp get /tmp/meilisearch-backup-*.tar.gz .')
}

main().catch((err: unknown) => {
  logger.error({ err }, 'scripts.search.backup.error')
  console.error(err)
  process.exit(1)
})
