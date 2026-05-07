import 'server-only'

import { cookies } from 'next/headers'
import { createServerClient as createSSRClient, type CookieOptions } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'

import { getSupabasePublicConfig, getSupabaseSecretKey } from '../env'
import type { Database } from './database.types'

/**
 * Client Supabase server-side, lié au cookie httpOnly de la requête courante.
 * Source d'authentification de référence côté server : appeler `auth.getUser()`
 * (qui vérifie le JWT) plutôt que `getSession()`.
 */
export async function createServerClient() {
  const { url, key } = getSupabasePublicConfig()
  const cookieStore = await cookies()
  return createSSRClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }: { name: string; value: string; options: CookieOptions }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // setAll appelé depuis un Server Component pur : ignore. Le middleware
          // refresh se chargera de mettre à jour le cookie côté response.
        }
      },
    },
  })
}

/**
 * Client admin Supabase (clé sb_secret_*), à n'utiliser QUE pour les opérations
 * privilégiées (admin API, bypass RLS) dans des modules server-only. NE JAMAIS
 * importer depuis un composant client.
 */
export function createAdminClient() {
  const { url } = getSupabasePublicConfig()
  const secret = getSupabaseSecretKey()
  return createClient<Database>(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
