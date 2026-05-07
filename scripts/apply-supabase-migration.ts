import fs from 'node:fs'
import path from 'node:path'

import pg from 'pg'

const { Client } = pg

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL not set')

const file = process.argv[2]
if (!file) throw new Error('usage: tsx apply-supabase-migration.ts <path>')

const sql = fs.readFileSync(path.resolve(file), 'utf8')
const client = new Client({ connectionString: url })
await client.connect()
try {
  await client.query(sql)
  console.log(`✅ Applied: ${file}`)
} catch (err) {
  console.error(`❌ Failed: ${file}`)
  console.error(err)
  process.exitCode = 1
} finally {
  await client.end()
}
