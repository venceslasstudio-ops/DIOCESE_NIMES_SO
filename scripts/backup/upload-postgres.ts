#!/usr/bin/env tsx

/**
 * Upload un backup PostgreSQL chiffré vers Supabase Storage
 * et applique la politique de rotation (30 jours sauf 1er du mois = 12 mois).
 *
 * Usage:
 *   pnpm tsx scripts/backup/upload-postgres.ts --file /tmp/backup-YYYY-MM-DD.sql.gz.gpg
 */

import { createClient } from '@supabase/supabase-js'
import { getEnv } from '@/lib/env'
import { getBackupsToDelete } from '@/lib/backup/rotation'
import * as fs from 'fs'

function parseArgs() {
  const args = process.argv.slice(2)
  const fileIndex = args.indexOf('--file')
  const file = fileIndex !== -1 ? args[fileIndex + 1] : undefined
  return { file }
}

async function main() {
  const { file } = parseArgs()
  if (!file || !fs.existsSync(file)) {
    console.error('Usage: pnpm tsx scripts/backup/upload-postgres.ts --file <path>')
    process.exit(1)
  }

  const env = getEnv()
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    console.error('SUPABASE_URL et SUPABASE_SECRET_KEY requis')
    process.exit(1)
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY)

  // Extraction de la date depuis le nom de fichier (backup-YYYY-MM-DD.sql.gz.gpg)
  const match = /backup-(\d{4}-\d{2}-\d{2})\.sql\.gz\.gpg/.exec(file)
  const date = match ? match[1] : new Date().toISOString().slice(0, 10)
  const s3Path = `postgres/${date}.sql.gz.gpg`

  // Upload
  console.log(`→ Uploading ${s3Path}...`)
  const data = fs.readFileSync(file)
  const { error } = await supabase.storage.from('backups').upload(s3Path, data, {
    upsert: true,
    contentType: 'application/octet-stream',
  })

  if (error) {
    console.error('Upload failed:', error)
    process.exit(1)
  }
  console.log(`✅ Upload OK: ${s3Path}`)

  // Rotation
  console.log('→ Rotation...')
  const { data: existingFiles, error: listError } = await supabase.storage
    .from('backups')
    .list('postgres')
  if (listError) {
    console.error('List failed:', listError)
    process.exit(1)
  }

  const names = existingFiles.map((f) => f.name).filter((n): n is string => typeof n === 'string')
  const toDelete = getBackupsToDelete(names)

  if (toDelete.length > 0) {
    const paths = toDelete.map((n) => `postgres/${n}`)
    const { error: delError } = await supabase.storage.from('backups').remove(paths)
    if (delError) {
      console.error('Rotation delete failed:', delError)
      // On ne quitte pas en erreur — le backup est sauf
    } else {
      for (const n of toDelete) {
        console.log(`🗑️  Rotated out: ${n}`)
      }
    }
  } else {
    console.log('→ Nothing to rotate.')
  }
}

main().catch((err: unknown) => {
  console.error(err)
  process.exit(1)
})
