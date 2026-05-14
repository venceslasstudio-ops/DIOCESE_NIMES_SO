import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'

import { getEnv, getSupabasePublicConfig, getSupabaseSecretKey } from '@/lib/env'
import { createServerClient as createSSRClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { logger } from '@/lib/logger'

export const runtime = 'nodejs'

const RoleSchema = z.object({
  role: z.enum([
    'super-admin',
    'pretre',
    'contributeur',
    'moderateur',
    'utilisateur-verifie',
    'utilisateur',
  ]),
})

const FIXTURE_PASSWORD = 'dev-fixture-only-not-secret'

function fixtureEmailForRole(role: string): string {
  return `e2e+${role}@nimes-sud.catholique.fr`
}

/**
 * Endpoint dev-only consommé par tests/e2e/fixtures/auth.ts pour produire une
 * session Supabase réelle correspondant à un rôle donné.
 *
 * Gating dur :
 *  - `ENABLE_DEV_AUTH=true` requis (Zod, défaut false)
 *  - `NODE_ENV !== 'production'` requis (refus en prod même si flag oublié actif)
 *  - `NEXT_PUBLIC_ENVIRONMENT !== 'production'` requis (double ceinture)
 */
export async function POST(request: NextRequest) {
  const env = getEnv()

  if (
    !env.ENABLE_DEV_AUTH ||
    env.NODE_ENV === 'production' ||
    env.NEXT_PUBLIC_ENVIRONMENT === 'production'
  ) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  let parsed: z.infer<typeof RoleSchema>
  try {
    const body: unknown = await request.json()
    parsed = RoleSchema.parse(body)
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  const { role } = parsed
  const email = fixtureEmailForRole(role)
  const { url } = getSupabasePublicConfig()
  const secret = getSupabaseSecretKey()
  const admin = createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // 1) Trouver / créer l'utilisateur Supabase fixture
  const list = await admin.auth.admin.listUsers({ perPage: 200 })
  let sbUser = list.data.users.find((u) => u.email?.toLowerCase() === email) ?? null

  if (!sbUser) {
    const created = await admin.auth.admin.createUser({
      email,
      password: FIXTURE_PASSWORD,
      email_confirm: true,
      user_metadata: { fixture: true, role },
    })
    if (created.error) {
      logger.warn({ op: 'dev-login.create-failed', err: created.error.message })
      return NextResponse.json({ error: 'fixture-create-failed' }, { status: 500 })
    }
    sbUser = created.data.user
  } else {
    await admin.auth.admin.updateUserById(sbUser.id, { password: FIXTURE_PASSWORD })
  }

  // 2) Promouvoir le rôle Payload (trigger Postgres a créé la ligne)
  const { getPayload } = await import('@/lib/payload/getPayloadHMR')
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'utilisateurs',
    where: { supabase_uid: { equals: sbUser.id } },
    limit: 1,
    overrideAccess: true,
  })
  if (docs[0] && (docs[0].role !== role || docs[0].verifie !== (role !== 'utilisateur'))) {
    await payload.update({
      collection: 'utilisateurs',
      id: docs[0].id,
      data: { role, verifie: role !== 'utilisateur' },
      overrideAccess: true,
    })
  }

  // 3) Créer la session via signInWithPassword sur un client SSR qui écrit les cookies
  const cookieStore = await cookies()
  const ssr = createSSRClient(url, env.SUPABASE_PUBLISHABLE_KEY ?? env.SUPABASE_ANON_KEY ?? '', {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          cookieStore.set(name, value, options)
        }
      },
    },
  })
  const { error: signInErr } = await ssr.auth.signInWithPassword({
    email,
    password: FIXTURE_PASSWORD,
  })
  if (signInErr) {
    logger.warn({ op: 'dev-login.sign-in-failed', err: signInErr.message })
    return NextResponse.json({ error: 'sign-in-failed' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, role, email })
}
