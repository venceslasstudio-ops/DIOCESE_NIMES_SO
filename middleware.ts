import { NextResponse, type NextRequest } from 'next/server'
import { Ratelimit } from '@upstash/ratelimit'
import { kv } from '@vercel/kv'

import { updateSession } from '@/lib/supabase/middleware'

const ADMIN_ROLES = new Set(['super-admin', 'pretre', 'contributeur', 'moderateur'])

// Routes qui nécessitent une session utilisateur active (app frontend).
const PROTECTED_PREFIXES = [
  '/parametres',
  '/notifications',
  '/communaute/messagerie',
  '/onboarding',
]

// Chemins exemptés du redirect onboarding (CGU non acceptées)
const ONBOARDING_EXEMPT = [
  '/onboarding',
  '/connexion',
  '/auth',
  '/legal',
  '/api',
  '/admin',
  '/_next',
  '/icons',
  '/favicon.ico',
  '/manifest.json',
  '/sw.js',
  '/offline',
]

const REQUEST_ID_HEADER = 'x-request-id'

// Chemins exclus du mode maintenance (admin + health + api interne)
// /api/globals/ doit être exclue car checkMaintenanceEnabled la fetch — évite la boucle infinie
const MAINTENANCE_BYPASS = [
  '/admin',
  '/api/health',
  '/api/maintenance-status',
  '/api/globals/',
  '/maintenance',
]

// Rate limiting for public form submissions
const publicApiRatelimit = new Ratelimit({
  redis: kv,
  limiter: Ratelimit.slidingWindow(5, '1 h'),
  analytics: false,
})

// Cache maintenance per-isolate (best-effort — réinitialisé lors d'un cold start)
let maintenanceCache: { enabled: boolean; at: number } | null = null
const MAINTENANCE_CACHE_TTL = 60_000

async function checkMaintenanceEnabled(baseUrl: string): Promise<boolean> {
  if (maintenanceCache && Date.now() - maintenanceCache.at < MAINTENANCE_CACHE_TTL) {
    return maintenanceCache.enabled
  }
  try {
    const res = await fetch(`${baseUrl}/api/globals/settings`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return false
    const data = (await res.json()) as { enableMaintenance?: boolean }
    const enabled = data.enableMaintenance ?? false
    maintenanceCache = { enabled, at: Date.now() }
    return enabled
  } catch {
    // Fail-open : en cas d'erreur, pas de maintenance forcée
    return false
  }
}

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

  // Rate Limiting (Public APIs)
  if (pathname === '/api/intentions-priere' && request.method === 'POST') {
    const ip =
      request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? '127.0.0.1'
    const identifier = `rl_intentions_${ip}`
    const { success, limit, reset, remaining } = await publicApiRatelimit.limit(identifier)

    if (!success) {
      return NextResponse.json(
        { error: 'Trop de requêtes. Veuillez réessayer plus tard.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': limit.toString(),
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': reset.toString(),
            'Retry-After': Math.ceil((reset - Date.now()) / 1000).toString(),
          },
        },
      )
    }
  }

  // Mode maintenance — vérification avant toute autre logique (sauf bypass)
  // startsWith(p + '/') évite que '/maintenance-foo' bypasse à cause de '/maintenance'
  const bypassMaintenance = MAINTENANCE_BYPASS.some(
    (p) => pathname === p || pathname.startsWith(p + '/'),
  )
  if (!bypassMaintenance) {
    const baseUrl = request.nextUrl.origin
    const inMaintenance = await checkMaintenanceEnabled(baseUrl)
    if (inMaintenance) {
      const maintenanceUrl = request.nextUrl.clone()
      maintenanceUrl.pathname = '/maintenance'
      maintenanceUrl.search = ''
      return NextResponse.redirect(maintenanceUrl, { status: 302 })
    }
  }

  // Refresh session pour toutes les routes (sauf assets) → cookie à jour
  const { response, user } = await updateSession(request)

  // Garde routes frontend protégées → redirect /connexion?next=<pathname>
  const isProtectedFrontend = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))
  if (isProtectedFrontend && !user) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/connexion'
    loginUrl.search = ''
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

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

  // Onboarding guard : utilisateur connecté sans CGU/Confidentialité acceptées
  // → redirect onboarding. On se fie aux flags app_metadata du JWT (best-effort)
  // car le middleware Edge ne peut pas charger Payload. La page /onboarding fait
  // la vérification canonique côté serveur.
  if (user) {
    const meta = user.app_metadata as {
      cguAccepted?: boolean
      confAccepted?: boolean
    } | null
    const cguOk = meta?.cguAccepted ?? true
    const confOk = meta?.confAccepted ?? true
    const needsOnboardingRedirect = !cguOk || !confOk

    const isExempt = ONBOARDING_EXEMPT.some((p) => pathname === p || pathname.startsWith(p + '/'))

    if (needsOnboardingRedirect && !isExempt) {
      const onboardUrl = request.nextUrl.clone()
      onboardUrl.pathname = '/onboarding'
      onboardUrl.search = ''
      if (pathname !== '/') {
        onboardUrl.searchParams.set('next', pathname)
      }
      return NextResponse.redirect(onboardUrl)
    }
  }

  // Headers QR scan pages (no-cache + noindex)
  if (pathname.startsWith('/i/')) {
    response.headers.set('Cache-Control', 'no-store')
    response.headers.set('X-Robots-Tag', 'noindex')
    // Cookie anti-link-sharing : timestamp du scan lié au code QR (10 min)
    const qrMatch = /^\/i\/([^/]+)$/.exec(pathname)
    if (qrMatch) {
      response.cookies.set('qr_last_scan', `${qrMatch[1] ?? ''}:${Date.now().toString()}`, {
        maxAge: 600,
        path: '/',
        sameSite: 'lax',
      })
    }
  }

  response.headers.set(REQUEST_ID_HEADER, requestId)
  // Propagation vers les Server Components via headers() (mécanisme Next.js x-middleware-request-*)
  response.headers.set(`x-middleware-request-${REQUEST_ID_HEADER}`, requestId)

  // Security headers de base (l'audit CSP/HSTS complet vit dans story 9.4).
  // Posés ici par défaut pour ne pas attendre Epic 9 sur des bonnes pratiques cheap.
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('X-Frame-Options', 'SAMEORIGIN')
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(self), geolocation=(self), payment=()',
  )

  return response
}

export const config = {
  matcher: [
    // Tout sauf assets statiques, images optimisées et favicon
    '/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|sw.js).*)',
  ],
}
