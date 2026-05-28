import 'server-only'

import { cookies } from 'next/headers'
import { createServerClient as createSSRClient, type CookieOptions } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'

import { getEnv } from '../env'

/**
 * Client Supabase server-side, lié au cookie de session de la requête courante.
 * Mode lecture-seule en pratique : l'app paroissien n'écrit pas (cf. Payload côté
 * contributeur dans le repo principal).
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
          // setAll appelé depuis un Server Component pur : ignore.
        }
      },
    },
  })
}

/**
 * Client anonyme (sans cookie) pour la lecture publique côté SSR.
 * Plus rapide : pas d'attente du cookieStore async.
 */
export function createAnonClient() {
  const env = getEnv()
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/**
 * Client admin (clé sb_secret_*). Optionnel — uniquement si SUPABASE_SECRET_KEY
 * est exposée côté worker (par défaut on ne l'expose pas pour paroissien).
 */
export function createAdminClient() {
  const env = getEnv()
  if (!env.SUPABASE_SECRET_KEY) {
    throw new Error('[paroissien/supabase] SUPABASE_SECRET_KEY non disponible.')
  }
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
