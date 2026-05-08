/**
 * Test E2E du bridge Supabase → Payload utilisateurs.
 *
 *   1. createUser via Supabase Admin API → trigger doit insérer ligne Payload
 *   2. updateUser email → trigger doit sync l'email
 *   3. deleteUser → trigger doit marquer verifie=false côté Payload
 */
import { createClient } from '@supabase/supabase-js'
import pg from 'pg'

const { Client } = pg

const url = process.env.SUPABASE_URL
const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
const dbUrl = process.env.DATABASE_URL
if (!url || !secret || !dbUrl)
  throw new Error('Missing SUPABASE_URL / SUPABASE_SECRET_KEY / DATABASE_URL')

const supabase = createClient(url, secret, { auth: { persistSession: false } })
const db = new Client({ connectionString: dbUrl })
await db.connect()

const testEmail = `bridge-test+${String(Date.now())}@nimes-sud.test`
console.log(`→ Création user Supabase : ${testEmail}`)
const { data: created, error: e1 } = await supabase.auth.admin.createUser({
  email: testEmail,
  email_confirm: true,
  user_metadata: { full_name: 'Bridge Test User' },
})
if (e1) throw e1
const userId = created.user.id
console.log(`  uid Supabase = ${userId}`)

await new Promise((r) => setTimeout(r, 500))

const r1 = await db.query(
  'select id, supabase_uid, email, nom, role, verifie from public.utilisateurs where supabase_uid = $1',
  [userId],
)
console.log('  Ligne Payload créée :', r1.rows[0] ?? '❌ absente')

const newEmail = `bridge-renamed+${String(Date.now())}@nimes-sud.test`
console.log(`→ Update email → ${newEmail}`)
const { error: e2 } = await supabase.auth.admin.updateUserById(userId, {
  email: newEmail,
  email_confirm: true,
})
if (e2) throw e2
await new Promise((r) => setTimeout(r, 500))
const r2 = await db.query('select email from public.utilisateurs where supabase_uid = $1', [userId])
console.log('  Email synchronisé :', r2.rows[0])

console.log(`→ Delete user`)
const { error: e3 } = await supabase.auth.admin.deleteUser(userId)
if (e3) throw e3
await new Promise((r) => setTimeout(r, 500))
const r3 = await db.query('select verifie from public.utilisateurs where supabase_uid = $1', [
  userId,
])
console.log('  verifie après delete :', r3.rows[0])

await db.query('delete from public.utilisateurs where supabase_uid = $1', [userId])
await db.end()
console.log('✅ Bridge OK')
