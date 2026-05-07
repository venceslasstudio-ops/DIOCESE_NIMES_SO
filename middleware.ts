import { NextResponse, type NextRequest } from 'next/server'

import { updateSession } from '@/lib/supabase/middleware'

const ADMIN_ROLES = new Set(['super-admin', 'pretre', 'contributeur', 'moderateur'])

const REQUEST_ID_HEADER = 'x-request-id'

/**
 * Middleware Next.js — refresh la session Supabase à chaque requête, et
 * protège l'admin Payload (`/admin`).
 *
 * Important : le middleware ne charge PAS le user Payload (Edge runtime
 * incompatible avec Payload). Il s'appuie sur `app_metadata.role` injecté
 * dans le JWT Supabase via un trigger ou un Edge Function (cf. story 1.7).
 * Le contrôle final reste côté server (auth strategy Payload).
 *
 * Tant que la propagation du rôle dans le JWT n'est pas faite (story 1.7),
 * on se contente de vérifier la présence d'une session Supabase. La page
 * `/admin/login` reste publique.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Génère un requestId unique par requête — jamais depuis le client (log injection)
  const requestId = crypto.randomUUID()

  // Refresh session pour toutes les routes (sauf assets) → cookie à jour
  const { response, user } = await updateSession(request)

  // Garde admin
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin-login')) {
    if (!user) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = '/admin-login'
      loginUrl.search = ''
      loginUrl.searchParams.set('next', pathname)
      return NextResponse.redirect(loginUrl)
    }
    // Vérification de rôle "best-effort" depuis app_metadata si dispo.
    const role = (user.app_metadata as { role?: string } | null)?.role
    if (role && !ADMIN_ROLES.has(role)) {
      const home = request.nextUrl.clone()
      home.pathname = '/'
      home.searchParams.set('error', 'forbidden')
      return NextResponse.redirect(home)
    }
  }

  response.headers.set(REQUEST_ID_HEADER, requestId)
  return response
}

export const config = {
  matcher: [
    // Tout sauf assets statiques, images optimisées et favicon
    '/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|sw.js).*)',
  ],
}
