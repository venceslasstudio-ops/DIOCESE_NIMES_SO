#!/usr/bin/env tsx

/**
 * Restore Supabase Storage depuis une archive chiffrée GPG.
 *
 * Usage:
 *   pnpm tsx scripts/backup/restore-storage.ts --date YYYY-MM-DD --bucket <bucket> [--prefix <prefix>] [--yes]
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
  const bucket = args[args.indexOf('--bucket') + 1]
  const prefix = args[args.indexOf('--prefix') + 1]
  const yes = args.includes('--yes')
  return { date, bucket, prefix, yes }
}

async function main() {
  const { date, bucket, prefix, yes } = parseArgs()

  if (!date || !bucket) {
    console.error(
      'Usage: pnpm tsx scripts/backup/restore-storage.ts --date YYYY-MM-DD --bucket <bucket> [--prefix <prefix>] [--yes]',
    )
    process.exit(1)
  }

  const env = getEnv()
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    console.error('SUPABASE_URL et SUPABASE_SECRET_KEY requis')
    process.exit(1)
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY)
  const remotePath = `storage/${date}.tar.gz.gpg`
  const localDir = path.resolve('/tmp/restore-storage')
  fs.mkdirSync(localDir, { recursive: true })

  const gpgFile = path.join(localDir, `${date}.tar.gz.gpg`)
  const gzFile = path.join(localDir, `${date}.tar.gz`)
  const extractDir = path.join(localDir, 'extract')

  // 1. Download
  console.log(`📥 Downloading ${remotePath}...`)
  const { data, error } = await supabase.storage.from('backups').download(remotePath)
  if (error) {
    logger.error({ error }, 'restore.storage.download_failed')
    console.error('❌ Download failed:', error.message)
    process.exit(1)
  }
  fs.writeFileSync(gpgFile, Buffer.from(await data.arrayBuffer()))

  // 2. Decrypt
  console.log('🔓 Decrypting GPG...')
  execSync(`gpg --batch --yes --output "${gzFile}" --decrypt "${gpgFile}"`, { stdio: 'inherit' })

  // 3. Extract
  console.log('📦 Extracting TAR...')
  fs.mkdirSync(extractDir, { recursive: true })
  execSync(`tar -xzf "${gzFile}" -C "${extractDir}"`)

  // 4. Confirmation
  if (!yes) {
    console.log(`\n⚠️  About to upload extracted files to bucket "${bucket}".`)
    console.log('   Type "yes" to continue:')
    const input = fs.readFileSync(0, 'utf-8').trim()
    if (input !== 'yes') {
      console.log('Aborted.')
      process.exit(0)
    }
  }

  // 5. Upload
  const sourceDir = path.join(extractDir, bucket)
  if (!fs.existsSync(sourceDir)) {
    console.error(`❌ Expected directory not found: ${sourceDir}`)
    process.exit(1)
  }

  const files = fs.readdirSync(sourceDir, { recursive: true }) as string[]
  for (const relativePath of files) {
    const fullPath = path.join(sourceDir, relativePath)
    if (fs.statSync(fullPath).isDirectory()) continue

    const uploadPath = prefix ? `${prefix}/${relativePath}` : relativePath
    const fileData = fs.readFileSync(fullPath)

    const { error: upError } = await supabase.storage.from(bucket).upload(uploadPath, fileData, {
      upsert: true,
    })

    if (upError) {
      logger.error({ path: uploadPath, error: upError }, 'restore.storage.upload_failed')
      console.error(`❌ Upload failed for ${uploadPath}:`, upError.message)
    } else {
      console.log(`   ✅ ${uploadPath}`)
    }
  }

  // 6. Cleanup
  fs.rmSync(localDir, { recursive: true, force: true })

  console.log('✅ Storage restore completed.')
}

main().catch((err: unknown) => {
  logger.error({ err }, 'restore.storage.error')
  console.error(err)
  process.exit(1)
})
