#!/usr/bin/env tsx

/**
 * Restore Supabase Auth users depuis un backup JSON chiffré GPG.
 *
 * Usage:
 *   pnpm tsx scripts/backup/restore-auth.ts --date YYYY-MM-DD --target-project-ref <ref> [--yes]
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
  const targetProjectRef = args[args.indexOf('--target-project-ref') + 1]
  const yes = args.includes('--yes')
  return { date, targetProjectRef, yes }
}

interface AuthUserRecord {
  id: string
  email?: string
  phone?: string
  created_at: string
  updated_at: string
  email_confirmed_at?: string
  phone_confirmed_at?: string
  last_sign_in_at?: string
  app_metadata?: Record<string, unknown>
  user_metadata?: Record<string, unknown>
  identities?: unknown[]
  role?: string
}

async function main() {
  const { date, targetProjectRef, yes } = parseArgs()

  if (!date || !targetProjectRef) {
    console.error(
      'Usage: pnpm tsx scripts/backup/restore-auth.ts --date YYYY-MM-DD --target-project-ref <ref> [--yes]',
    )
    process.exit(1)
  }

  const env = getEnv()
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    console.error('SUPABASE_URL et SUPABASE_SECRET_KEY requis')
    process.exit(1)
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY)
  const remotePath = `auth/${date}.json.gz.gpg`
  const localDir = path.resolve('/tmp/restore-auth')
  fs.mkdirSync(localDir, { recursive: true })

  const gpgFile = path.join(localDir, `${date}.json.gz.gpg`)
  const gzFile = path.join(localDir, `${date}.json.gz`)
  const jsonFile = path.join(localDir, `${date}.json`)

  // 1. Download
  console.log(`📥 Downloading ${remotePath}...`)
  const { data, error } = await supabase.storage.from('backups').download(remotePath)
  if (error) {
    logger.error({ error }, 'restore.auth.download_failed')
    console.error('❌ Download failed:', error.message)
    process.exit(1)
  }
  fs.writeFileSync(gpgFile, Buffer.from(await data.arrayBuffer()))

  // 2. Decrypt
  console.log('🔓 Decrypting GPG...')
  execSync(`gpg --batch --yes --output "${gzFile}" --decrypt "${gpgFile}"`, { stdio: 'inherit' })

  // 3. Gunzip
  console.log('📦 Decompressing...')
  execSync(`gunzip -f "${gzFile}"`)

  // 4. Parse
  const users = JSON.parse(fs.readFileSync(jsonFile, 'utf-8')) as AuthUserRecord[]
  console.log(`👤 ${users.length} users to restore.`)

  // 5. Confirmation
  if (!yes) {
    console.log(
      `\n⚠️  About to create/update ${users.length} users in project ${targetProjectRef}.`,
    )
    console.log('   Type "yes" to continue:')
    const input = fs.readFileSync(0, 'utf-8').trim()
    if (input !== 'yes') {
      console.log('Aborted.')
      process.exit(0)
    }
  }

  // 6. Restore (idempotent — skip si email existe déjà)
  const targetUrl = `https://${targetProjectRef}.supabase.co`
  const targetClient = createClient(targetUrl, env.SUPABASE_SECRET_KEY)

  let created = 0
  let skipped = 0
  let failed = 0

  for (const user of users) {
    try {
      // Vérifier existence par id (idempotent)
      const { data: existing } = await targetClient.auth.admin.getUserById(user.id)
      if (existing.user) {
        skipped++
        continue
      }

      await targetClient.auth.admin.createUser({
        email: user.email,
        email_confirm: !!user.email_confirmed_at,
        phone: user.phone,
        phone_confirm: !!user.phone_confirmed_at,
        user_metadata: user.user_metadata,
        app_metadata: user.app_metadata,
      })
      created++
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      logger.error({ userId: user.id, error: msg }, 'restore.auth.user_failed')
      failed++
    }
  }

  // 7. Cleanup
  fs.rmSync(localDir, { recursive: true, force: true })

  console.log(`✅ Restore completed: ${created} created, ${skipped} skipped, ${failed} failed.`)
}

main().catch((err: unknown) => {
  logger.error({ err }, 'restore.auth.error')
  console.error(err)
  process.exit(1)
})
