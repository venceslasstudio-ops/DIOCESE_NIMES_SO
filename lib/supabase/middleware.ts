import { createServerClient as createSSRClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { getSupabasePublicConfig } from '../env'
import type { Database } from './database.types'

/**
 * Refresh la session Supabase à chaque requête middleware. Retourne la
 * NextResponse à propager + le user (validé via getUser, pas getSession).
 */
export async function updateSession(request: NextRequest) {
  const { url, key } = getSupabasePublicConfig()
  let response = NextResponse.next({ request })

  const supabase = createSSRClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        )
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  return { response, supabase, user }
}
