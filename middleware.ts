import { clerkMiddleware } from '@clerk/nextjs/server'
import { NextResponse, type NextRequest } from 'next/server'

import { generateNonce, buildCspPolicy, getCspMode } from '@/lib/security/csp'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getEnv } from '@/lib/env'

// Routes qui nécessitent une session utilisateur active (app frontend).
const PROTECTED_PREFIXES = [
  '/parametres',
  '/notifications',
  '/messagerie',
  '/communaute/messagerie',
  '/onboarding',
]

const REQUEST_ID_HEADER = 'x-request-id'

// Chemins exclus du mode maintenance (admin + health + api interne)
const MAINTENANCE_BYPASS = [
  '/admin',
  '/api/health',
  '/api/maintenance-status',
  '/api/globals/',
  '/maintenance',
]

// Routes exemptées des headers de sécurité (CSP report endpoint, health probes)
const SECURITY_HEADERS_EXEMPT = ['/api/csp-report', '/api/health']

// Domaine canonique de production (story 9.6)
const CANONICAL_HOST = getEnv().NEXT_PUBLIC_CANONICAL_HOST
const PAGES_DEV_HOST = 'paroisse-nimes-sud.pages.dev'

// Cache maintenance per-isolate (best-effort — réinitialisé lors d'un cold start)
let maintenanceCache: { enabled: boolean; at: number } | null = null
const MAINTENANCE_CACHE_TTL = 60_000
let maintenanceInflight: Promise<void> | null = null

async function refreshMaintenance(baseUrl: string): Promise<void> {
  try {
    const res = await fetch(`${baseUrl}/api/globals/settings`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return
    const data = (await res.json()) as { enableMaintenance?: boolean }
    maintenanceCache = { enabled: data.enableMaintenance ?? false, at: Date.now() }
  } catch {
    /* fail-open */
  }
}

function readMaintenanceNonBlocking(baseUrl: string): boolean {
  const cache = maintenanceCache
  const fresh = cache && Date.now() - cache.at < MAINTENANCE_CACHE_TTL
  if (!fresh && !maintenanceInflight) {
    maintenanceInflight = refreshMaintenance(baseUrl).finally(() => {
      maintenanceInflight = null
    })
  }
  return cache?.enabled ?? false
}

/**
 * Middleware Next.js — auth via Clerk (clerkMiddleware) + sécurité (CSP, HSTS,
 * rate-limit), redirection canonique, rewrite sous-domaine contributeur,
 * mode maintenance. Les gardes fines (rôle admin, onboarding/CGU) sont
 * appliquées côté serveur (stratégie Payload Clerk + layout frontend) car le
 * runtime Edge ne peut pas charger Payload.
 */
export default clerkMiddleware(async (auth, request: NextRequest) => {
  const { pathname } = request.nextUrl
  const requestId = crypto.randomUUID()

  // Prefetch : on coupe court (pas d'auth/self-fetch pour chaque Link préchargé).
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch'
  if (isPrefetch) {
    const res = NextResponse.next({ request })
    res.headers.set(REQUEST_ID_HEADER, requestId)
    res.headers.set(`x-middleware-request-${REQUEST_ID_HEADER}`, requestId)
    return res
  }

  const host = request.headers.get('host') ?? request.nextUrl.host
  const isPagesDev = host === PAGES_DEV_HOST || host.endsWith(`.${PAGES_DEV_HOST}`)
  const isProdEnv = getEnv().NEXT_PUBLIC_ENVIRONMENT === 'production'

  // ─── Sous-domaine contributeur : admin.* / contributeur.* → /c/* ─────
  const hostnameOnly = (host.split(':')[0] ?? '').toLowerCase()
  const isContribHost =
    hostnameOnly.startsWith('admin.') || hostnameOnly.startsWith('contributeur.')
  const isExemptFromContribRewrite =
    pathname.startsWith('/c/') ||
    pathname === '/c' ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/icons/') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname.startsWith('/sitemap')
  if (isContribHost && !isExemptFromContribRewrite) {
    const target = pathname === '/' ? '/c' : `/c${pathname}`
    const rewriteUrl = new URL(target + request.nextUrl.search, request.url)
    const res = NextResponse.rewrite(rewriteUrl)
    res.headers.set(REQUEST_ID_HEADER, requestId)
    return res
  }

  // Redirection canonique : pages.dev (production) → domaine officiel
  if (host === PAGES_DEV_HOST && isProdEnv) {
    const canonicalUrl = new URL(
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
      `https://${CANONICAL_HOST}`,
    )
    return NextResponse.redirect(canonicalUrl, {
      status: 301,
      headers: { 'X-Robots-Tag': 'noindex, nofollow' },
    })
  }

  // Rate Limiting (Public APIs)
  if (pathname === '/api/intentions-priere' && request.method === 'POST') {
    const ip =
      request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? '127.0.0.1'
    const { allowed, retryAfterSeconds } = await checkKVRateLimit(
      `rl_intentions_${ip}`,
      5,
      3600,
      'rl',
    )
    if (!allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes. Veuillez réessayer plus tard.' },
        { status: 429, headers: { 'Retry-After': retryAfterSeconds.toString() } },
      )
    }
  }

  // Maintenance (lecture cache non-bloquante)
  const bypassMaintenance = MAINTENANCE_BYPASS.some(
    (p) => pathname === p || pathname.startsWith(p + '/'),
  )
  const baseUrl = request.nextUrl.origin
  if (!bypassMaintenance && readMaintenanceNonBlocking(baseUrl)) {
    const maintenanceUrl = request.nextUrl.clone()
    maintenanceUrl.pathname = '/maintenance'
    maintenanceUrl.search = ''
    return NextResponse.redirect(maintenanceUrl, { status: 302 })
  }

  // ─── Auth Clerk ───────────────────────────────────────────
  // IMPORTANT : on n'appelle `auth()` QUE sur les routes qui en ont besoin.
  // En mode dev Clerk (instance *.clerk.accounts.dev ≠ domaine de l'app),
  // résoudre la session déclenche un handshake = redirection + reload. Le faire
  // sur chaque page publique provoque un « flash » à chaque visite et avorte le
  // chargement des images en vol (symptôme « images une fois sur deux »). Les
  // pages publiques n'ont pas besoin de la session → on ne la résout pas.
  const isAdminGuarded = pathname.startsWith('/admin') && !pathname.startsWith('/admin-login')
  const isProtectedFrontend = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))

  if (isProtectedFrontend || isAdminGuarded) {
    // `auth.protect()` (et non `auth()` + redirect manuel) : en mode dev le
    // token de session expire toutes les 60 s et la session doit se rafraîchir
    // via un handshake (redirection FAPI → retour avec cookie frais). Un
    // `auth()` suivi d'un redirect manuel court-circuitait ce handshake → la
    // session établie côté client n'était jamais reconnue côté serveur et les
    // routes protégées rebondissaient en boucle vers /connexion. `protect()`
    // déclenche le handshake puis ne redirige que si l'utilisateur est
    // réellement déconnecté.
    const loginPath = isAdminGuarded ? '/admin-login' : '/connexion'
    const unauthenticatedUrl = new URL(loginPath, request.url)
    unauthenticatedUrl.searchParams.set('next', pathname)
    await auth.protect({ unauthenticatedUrl: unauthenticatedUrl.toString() })
  }

  const response = NextResponse.next({ request })
  response.headers.set(REQUEST_ID_HEADER, requestId)
  response.headers.set(`x-middleware-request-${REQUEST_ID_HEADER}`, requestId)
  // Expose le pathname aux Server Components (enforcement onboarding côté layout).
  response.headers.set('x-middleware-request-x-pathname', pathname)

  if (isPagesDev) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }

  // ─── Security headers (story 9.4) ─────────────────────────
  const skipSecurityHeaders = SECURITY_HEADERS_EXEMPT.some(
    (p) => pathname === p || pathname.startsWith(p + '/'),
  )
  if (!skipSecurityHeaders) {
    const nonce = generateNonce()
    response.headers.set('x-middleware-request-x-nonce', nonce)
    const csp = buildCspPolicy({ nonce, mode: getCspMode() })
    response.headers.set(csp.headerName, csp.value)
    response.headers.set('Reporting-Endpoints', 'csp-endpoint="/api/csp-report"')
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload',
    )
    response.headers.set('Cross-Origin-Opener-Policy', 'same-origin')
    response.headers.set('Cross-Origin-Resource-Policy', 'same-site')
    response.headers.set('Cross-Origin-Embedder-Policy', 'credentialless')
    response.headers.set('X-DNS-Prefetch-Control', 'on')
    response.headers.set('Origin-Agent-Cluster', '?1')
    response.headers.set('X-Content-Type-Options', 'nosniff')
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.headers.set('X-Frame-Options', 'DENY')
    response.headers.set(
      'Permissions-Policy',
      'camera=(), microphone=(self), geolocation=(self), payment=()',
    )
  }

  return response
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|sw.js).*)'],
}
