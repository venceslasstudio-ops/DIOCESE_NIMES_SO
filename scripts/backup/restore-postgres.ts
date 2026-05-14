#!/usr/bin/env tsx

/**
 * Restore PostgreSQL depuis un backup chiffré GPG stocké dans Supabase Storage.
 *
 * Usage:
 *   pnpm tsx scripts/backup/restore-postgres.ts --date YYYY-MM-DD --target <connection-string> [--yes]
 */

import { createClient } from '@supabase/supabase-js'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import * as fs from 'fs'
import * as path from 'path'
import { execSync } from 'child_process'

function parseArgs() {
  const args = process.argv.slice(2)
  const date = args[args.indexOf('--date') + 1]
  const target = args[args.indexOf('--target') + 1]
  const yes = args.includes('--yes')
  return { date, target, yes }
}

async function main() {
  const { date, target, yes } = parseArgs()

  if (!date || !target) {
    console.error(
      'Usage: pnpm tsx scripts/backup/restore-postgres.ts --date YYYY-MM-DD --target <connection-string> [--yes]',
    )
    process.exit(1)
  }

  const env = getEnv()
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    console.error('SUPABASE_URL et SUPABASE_SECRET_KEY requis')
    process.exit(1)
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY)
  const remotePath = `postgres/${date}.sql.gz.gpg`
  const localDir = path.resolve('/tmp/restore-postgres')
  fs.mkdirSync(localDir, { recursive: true })

  const gpgFile = path.join(localDir, `${date}.sql.gz.gpg`)
  const gzFile = path.join(localDir, `${date}.sql.gz`)
  const sqlFile = path.join(localDir, `${date}.sql`)

  // 1. Download
  console.log(`📥 Downloading ${remotePath}...`)
  const { data, error } = await supabase.storage.from('backups').download(remotePath)
  if (error) {
    logger.error({ error }, 'restore.postgres.download_failed')
    console.error('❌ Download failed:', error.message)
    process.exit(1)
  }
  fs.writeFileSync(gpgFile, Buffer.from(await data.arrayBuffer()))

  // 2. Decrypt (interactive passphrase prompt)
  console.log('🔓 Decrypting GPG...')
  execSync(`gpg --batch --yes --output "${gzFile}" --decrypt "${gpgFile}"`, { stdio: 'inherit' })

  // 3. Gunzip
  console.log('📦 Decompressing...')
  execSync(`gunzip -f "${gzFile}"`)

  // 4. Confirmation
  if (!yes) {
    console.log(`\n⚠️  About to restore ${sqlFile} to target database.`)
    console.log('   This will DROP existing data. Type "yes" to continue:')
    const input = fs.readFileSync(0, 'utf-8').trim()
    if (input !== 'yes') {
      console.log('Aborted.')
      process.exit(0)
    }
  }

  // 5. Restore
  console.log('🔄 Restoring database...')
  execSync(`psql "${target}" -f "${sqlFile}"`, { stdio: 'inherit' })

  // 6. Cleanup
  fs.rmSync(localDir, { recursive: true, force: true })

  console.log('✅ Restore completed.')
}

main().catch((err: unknown) => {
  logger.error({ err }, 'restore.postgres.error')
  console.error(err)
  process.exit(1)
})
