import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'

import { getEnv, getSupabasePublicConfig, getSupabaseSecretKey } from '@/lib/env'
import { createServerClient as createSSRClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { logger } from '@/lib/logger'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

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
 * Endpoint dev-only consommé par /dev/login et tests/e2e/fixtures/auth.ts.
 *
 * Gating dur :
 *  - `ENABLE_DEV_AUTH=true` requis (Zod, défaut false)
 *  - `NODE_ENV !== 'production'` requis
 *  - `NEXT_PUBLIC_ENVIRONMENT !== 'production'` requis (double ceinture)
 */
export async function POST(request: NextRequest) {
  try {
    const env = getEnv()

    if (
      !env.ENABLE_DEV_AUTH ||
      env.NODE_ENV === 'production' ||
      env.NEXT_PUBLIC_ENVIRONMENT === 'production'
    ) {
      return NextResponse.json({ error: 'ENABLE_DEV_AUTH non activé' }, { status: 404 })
    }

    let parsed: z.infer<typeof RoleSchema>
    try {
      const body: unknown = await request.json()
      parsed = RoleSchema.parse(body)
    } catch {
      return NextResponse.json({ error: 'Payload invalide' }, { status: 400 })
    }

    const { role } = parsed
    const email = fixtureEmailForRole(role)
    const { url } = getSupabasePublicConfig()
    const secret = getSupabaseSecretKey()
    const admin = createClient(url, secret, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    // app_metadata pour bypasser l'onboarding guard du middleware
    const devAppMetadata = {
      role,
      cguAccepted: true,
      confAccepted: true,
      cguAcceptedVersion: '1.0.0',
      confAcceptedVersion: '1.0.0',
    }

    // 1) Trouver / créer l'utilisateur Supabase fixture
    const { data: listData, error: listErr } = await admin.auth.admin.listUsers({ perPage: 200 })
    if (listErr) {
      logger.warn({ op: 'dev-login.list-failed', err: listErr.message })
      return NextResponse.json({ error: `list-users-failed: ${listErr.message}` }, { status: 500 })
    }

    let sbUser = listData.users.find((u) => u.email?.toLowerCase() === email) ?? null

    if (!sbUser) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password: FIXTURE_PASSWORD,
        email_confirm: true,
        user_metadata: { fixture: true, role },
        app_metadata: devAppMetadata,
      })
      if (createErr) {
        logger.warn({ op: 'dev-login.create-failed', err: createErr.message })
        return NextResponse.json(
          { error: `fixture-create-failed: ${createErr.message}` },
          { status: 500 },
        )
      }
      sbUser = created.user
    } else {
      const { error: updateErr } = await admin.auth.admin.updateUserById(sbUser.id, {
        password: FIXTURE_PASSWORD,
        app_metadata: devAppMetadata,
      })
      if (updateErr) {
        logger.warn({ op: 'dev-login.update-failed', err: updateErr.message })
        return NextResponse.json(
          { error: `fixture-update-failed: ${updateErr.message}` },
          { status: 500 },
        )
      }
    }

    // 2) Upsert du record Payload Utilisateurs aligné sur le rôle demandé.
    //    Premier login fixture → create via Payload. Update existant → on
    //    bypasse `payload.update()` qui déclenche un bug v3 sur la query
    //    `payload_locked_documents` (deux colonnes `created_at` dans le
    //    SELECT DISTINCT). On utilise Drizzle directement pour patcher
    //    role + verifie.
    try {
      const { getPayload } = await import('@/lib/payload/getPayloadHMR')
      const payload = await getPayload()
      const { docs } = await payload.find({
        collection: 'utilisateurs',
        where: { supabase_uid: { equals: sbUser.id } },
        limit: 1,
        overrideAccess: true,
      })
      // verifie: on n'écrase PAS le flag verifie sur un user existant — sinon
      // l'accept E2E qui vient de passer verifie:true serait reset au prochain
      // login utilisateur de la même fixture. Au create initial uniquement, on
      // initialise verifie=true pour tout rôle non-utilisateur (staff fixtures).
      if (docs[0]) {
        // Ne pousser une mise à jour que si role a changé. verifie reste tel
        // qu'en base (test-only fixture, l'état post-accept doit persister).
        if (docs[0].role !== role) {
          const db = (payload as unknown as { db: { drizzle?: unknown; execute?: (q: unknown) => Promise<unknown> } }).db
          const drizzle = db.drizzle as { execute: (q: unknown) => Promise<unknown> } | undefined
          // Pour tout role !== 'utilisateur', on s'assure que verifie=true
          // (modos/prêtres/super-admin doivent être vérifiés). Pour 'utilisateur',
          // on laisse verifie inchangé.
          const newVerifie = role !== 'utilisateur' ? true : docs[0].verifie
          if (drizzle) {
            const { sql } = await import('drizzle-orm')
            await drizzle.execute(
              sql`UPDATE utilisateurs SET role = ${role}, verifie = ${newVerifie}, updated_at = NOW() WHERE id = ${docs[0].id}`,
            )
          } else {
            await payload.update({
              collection: 'utilisateurs',
              id: docs[0].id,
              data: { role, verifie: newVerifie },
              overrideAccess: true,
            })
          }
        }
      } else {
        await payload.create({
          collection: 'utilisateurs',
          data: {
            supabase_uid: sbUser.id,
            email,
            nom: `e2e ${role}`,
            role,
            verifie: role !== 'utilisateur',
            cguAcceptedVersion: '1.0.0',
            cguAcceptedAt: new Date().toISOString(),
            confAcceptedVersion: '1.0.0',
            confAcceptedAt: new Date().toISOString(),
          } as never,
          overrideAccess: true,
        })
      }
    } catch (payloadErr) {
      logger.warn({ op: 'dev-login.payload-upsert-failed', err: String(payloadErr) })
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
      return NextResponse.json({ error: `sign-in-failed: ${signInErr.message}` }, { status: 500 })
    }

    return NextResponse.json({ ok: true, role, email })
  } catch (err) {
    // Filet de sécurité — garantit un body JSON même sur exception inattendue
    const message = err instanceof Error ? err.message : String(err)
    logger.warn({ op: 'dev-login.unexpected-error', err: message })
    return NextResponse.json({ error: `unexpected: ${message}` }, { status: 500 })
  }
}
