import 'server-only'

import { cookies } from 'next/headers'
import { createServerClient as createSSRClient, type CookieOptions } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'

import { getEnv } from '../env'

/**
 * Client Supabase server-side, lié au cookie de session de la requête courante.
 * À utiliser dans les Server Components, Server Actions, route handlers.
 */
export async function createServerClient() {
  const env = getEnv()
  const cookieStore = await cookies()
  return createSSRClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(
            ({ name, value, options }: { name: string; value: string; options: CookieOptions }) => {
              cookieStore.set(name, value, options)
            },
          )
        } catch {
          // setAll appelé depuis un pur Server Component (sans Server Action) :
          // ignore. Le middleware refresh la session côté requête.
        }
      },
    },
  })
}

/**
 * Client admin (clé sb_secret_*). Optionnel — uniquement si SUPABASE_SECRET_KEY
 * est exposée côté worker contributeur. Sert au callback pour upsert la ligne
 * `utilisateurs` au premier login (bypass RLS).
 */
export function createAdminClient() {
  const env = getEnv()
  if (!env.SUPABASE_SECRET_KEY) {
    throw new Error('[contributeur/supabase] SUPABASE_SECRET_KEY non disponible.')
  }
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
