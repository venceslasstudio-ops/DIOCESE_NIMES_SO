import type { NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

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
     * On garde le matcher large : la logique fine (callback, /api/health,
     * /login, etc.) est dans `updateSession`.
     */
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|icons/|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff2?|ttf)$).*)',
  ],
}
