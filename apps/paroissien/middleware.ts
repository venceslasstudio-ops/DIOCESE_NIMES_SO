import type { NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

/**
 * Middleware paroissien — non bloquant.
 * On rafraîchit uniquement la session Supabase (cookies).
 * Aucune redirection : toutes les pages publiques restent publiques.
 */
export async function middleware(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match toutes les requêtes sauf :
     * - _next/static, _next/image
     * - favicon.ico, manifest.json
     * - assets statiques (icons/*, images, fonts)
     */
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|icons/|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff2?|ttf)$).*)',
  ],
}
