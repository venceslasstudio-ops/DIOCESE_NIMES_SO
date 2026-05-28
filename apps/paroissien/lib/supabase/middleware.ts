import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'

import { getEnv } from '../env'

/**
 * Refresh la session Supabase à chaque requête middleware.
 *
 * IMPORTANT — paroissien : pas de blocage de route.
 * Toutes les pages restent publiques. L'auth est strictement optionnelle.
 * Ce middleware sert uniquement à :
 *   - rafraîchir les cookies de session pour que `getCurrentUser()` marche
 *     en RSC sans race condition,
 *   - garantir un cookie store cohérent côté Server Actions (forms).
 *
 * Pattern officiel `@supabase/ssr` Next 15 :
 * https://supabase.com/docs/guides/auth/server-side/nextjs
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  const env = getEnv()
  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }: { name: string; value: string }) =>
            request.cookies.set(name, value),
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(
            ({ name, value, options }: { name: string; value: string; options: CookieOptions }) =>
              response.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // IMPORTANT : ne RIEN faire entre `createServerClient` et `getUser`
  // — la lecture déclenche le refresh éventuel des cookies via `setAll`.
  await supabase.auth.getUser()

  return response
}
