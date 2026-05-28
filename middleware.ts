import { NextResponse, type NextRequest } from 'next/server'

import { updateSession } from '@/lib/supabase/middleware'
import { generateNonce, buildCspPolicy, getCspMode } from '@/lib/security/csp'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getEnv } from '@/lib/env'
import { majorBumped } from '@/lib/legal/semver'

const ADMIN_ROLES = new Set(['super-admin', 'pretre', 'contributeur', 'moderateur'])

// Routes qui nécessitent une session utilisateur active (app frontend).
const PROTECTED_PREFIXES = [
  '/parametres',
  '/notifications',
  '/messagerie',
  '/communaute/messagerie',
  '/onboarding',
]

// Chemins exemptés du redirect onboarding (CGU non acceptées)
const ONBOARDING_EXEMPT = [
  '/onboarding',
  '/onboarding/legal-update',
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
  '/dev',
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

// Routes exemptées des headers de sécurité (CSP report endpoint, health probes)
const SECURITY_HEADERS_EXEMPT = ['/api/csp-report', '/api/health']

// Domaine canonique de production (story 9.6)
const CANONICAL_HOST = getEnv().NEXT_PUBLIC_CANONICAL_HOST
const PAGES_DEV_HOST = 'paroisse-nimes-sud.pages.dev'

// Cache maintenance per-isolate (best-effort — réinitialisé lors d'un cold start)
let maintenanceCache: { enabled: boolean; at: number } | null = null
const MAINTENANCE_CACHE_TTL = 60_000

// Cache legal versions per-isolate (TTL 60s)
let legalVersionsCache: {
  versions: { cgu: string | null; confidentialite: string | null }
  at: number
} | null = null
const LEGAL_VERSIONS_CACHE_TTL = 60_000

// Single-flight : évite N refreshes concurrents au cold-start.
let maintenanceInflight: Promise<void> | null = null
let legalVersionsInflight: Promise<void> | null = null

async function refreshLegalVersions(baseUrl: string): Promise<void> {
  try {
    const res = await fetch(`${baseUrl}/api/globals/legal-versions`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(2000),
    })
    if (!res.ok) return
    const data: { cgu?: string | null; confidentialite?: string | null } = await res.json()
    legalVersionsCache = {
      versions: { cgu: data.cgu ?? null, confidentialite: data.confidentialite ?? null },
      at: Date.now(),
    }
  } catch {
    /* fail-open : on garde l'ancien cache si présent */
  }
}

async function refreshMaintenance(baseUrl: string): Promise<void> {
  try {
    const res = await fetch(`${baseUrl}/api/globals/settings`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
    const data = (await res.json()) as { enableMaintenance?: boolean }
    maintenanceCache = { enabled: data.enableMaintenance ?? false, at: Date.now() }
  } catch {
    /* fail-open */
  }
}

/**
 * Lit la valeur cache de maintenance sans bloquer la requête.
 * - cache HIT et frais → utilise.
 * - cache présent mais stale → utilise la valeur stale, lance un refresh background.
 * - pas de cache → renvoie false (pas de maintenance par défaut) et déclenche un refresh.
 *
 * Conséquence assumée : la bascule prend jusqu'à `MAINTENANCE_CACHE_TTL`
 * à se propager à tous les isolates Cloudflare. Acceptable car la
 * maintenance est planifiée. Pour bascule urgente, vider le KV
 * `RATE_LIMIT_KV` ou déclencher un redéploiement.
 */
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

function readLegalVersionsNonBlocking(baseUrl: string): {
  cgu: string | null
  confidentialite: string | null
} {
  const cache = legalVersionsCache
  const fresh = cache && Date.now() - cache.at < LEGAL_VERSIONS_CACHE_TTL
  if (!fresh && !legalVersionsInflight) {
    legalVersionsInflight = refreshLegalVersions(baseUrl).finally(() => {
      legalVersionsInflight = null
    })
  }
  return cache?.versions ?? { cgu: null, confidentialite: null }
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

  // Prefetch requests fire for every visible Link (5 nav tabs prefetched at
  // mount + every in-page Link). Running auth refresh + self-fetches for
  // each one floods Supabase and inflates p75 click-to-paint. Real clicks
  // arrive with `rsc:1` but no prefetch header and still run full middleware.
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch'
  if (isPrefetch) {
    const res = NextResponse.next({ request })
    res.headers.set(REQUEST_ID_HEADER, requestId)
    res.headers.set(`x-middleware-request-${REQUEST_ID_HEADER}`, requestId)
    return res
  }

  // ─── Canonical redirect + preview noindex (story 9.6) ─────
  const host = request.headers.get('host') ?? request.nextUrl.host
  const isPagesDev = host === PAGES_DEV_HOST || host.endsWith(`.${PAGES_DEV_HOST}`)
  const isProdEnv = getEnv().NEXT_PUBLIC_ENVIRONMENT === 'production'

  // ─── Sous-domaine contributeur : admin.* / contributeur.* → /c/* ─────
  // L'app contributeur est sur app/(contributeur)/c/*. En prod elle est
  // exposée via admin.nimes-sud.catholique.fr. On rewrite (pas de redirect
  // visible) pour conserver l'URL "/" propre côté contributeur, sauf pour
  // les chemins déjà servis (Payload admin, API publiques, assets statiques).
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
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  }

  // Rate Limiting (Public APIs)
  if (pathname === '/api/intentions-priere' && request.method === 'POST') {
    const ip =
      request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? '127.0.0.1'
    const identifier = `rl_intentions_${ip}`
    const { allowed, retryAfterSeconds } = await checkKVRateLimit(identifier, 5, 3600, 'rl')

    if (!allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes. Veuillez réessayer plus tard.' },
        {
          status: 429,
          headers: {
            'Retry-After': retryAfterSeconds.toString(),
          },
        },
      )
    }
  }

  // Maintenance : lecture cache non-bloquante. Le refresh est lancé en
  // background (void) et bénéficie à la prochaine requête. Sécurité :
  // session reste bloquante.
  const bypassMaintenance = MAINTENANCE_BYPASS.some(
    (p) => pathname === p || pathname.startsWith(p + '/'),
  )
  const baseUrl = request.nextUrl.origin

  const maintenanceResult = bypassMaintenance ? false : readMaintenanceNonBlocking(baseUrl)
  const sessionResult = await updateSession(request)

  if (maintenanceResult) {
    const maintenanceUrl = request.nextUrl.clone()
    maintenanceUrl.pathname = '/maintenance'
    maintenanceUrl.search = ''
    return NextResponse.redirect(maintenanceUrl, { status: 302 })
  }

  const { response, user } = sessionResult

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
  // ou avec un major bump détecté → redirect onboarding ou legal-update.
  // On se fie aux versions app_metadata du JWT (best-effort) car le middleware
  // Edge ne peut pas charger Payload. La page /onboarding fait la vérification
  // canonique côté serveur.
  if (user) {
    const meta = user.app_metadata as {
      cguAccepted?: boolean
      confAccepted?: boolean
      cguAcceptedVersion?: string | null
      confAcceptedVersion?: string | null
    } | null

    // Skip la lecture legal-versions sur les chemins exemptés (auth,
    // onboarding, api, admin…) — pas la peine de déclencher le refresh
    // background pour rien. Sinon : lecture cache non-bloquante.
    const isExemptEarly = ONBOARDING_EXEMPT.some(
      (p) => pathname === p || pathname.startsWith(p + '/'),
    )
    const currentVersions = isExemptEarly
      ? { cgu: null, confidentialite: null }
      : readLegalVersionsNonBlocking(baseUrl)

    // Détection major bump (semver)
    let needsLegalUpdate = false
    let needsOnboardingRedirect = false

    const acceptedCguVersion = meta?.cguAcceptedVersion ?? null
    const acceptedConfVersion = meta?.confAcceptedVersion ?? null

    // Si l'utilisateur n'a jamais accepté (aucune version enregistrée)
    // et n'a pas les anciens flags boolean non plus
    const hasNeverAcceptedCgu = !acceptedCguVersion && !meta?.cguAccepted
    const hasNeverAcceptedConf = !acceptedConfVersion && !meta?.confAccepted

    if (hasNeverAcceptedCgu || hasNeverAcceptedConf) {
      needsOnboardingRedirect = true
    } else {
      // Vérifier major bump
      if (currentVersions.cgu && majorBumped(acceptedCguVersion, currentVersions.cgu)) {
        needsLegalUpdate = true
      }
      if (
        currentVersions.confidentialite &&
        majorBumped(acceptedConfVersion, currentVersions.confidentialite)
      ) {
        needsLegalUpdate = true
      }
    }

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

    if (needsLegalUpdate && !isExempt) {
      const legalUpdateUrl = request.nextUrl.clone()
      legalUpdateUrl.pathname = '/onboarding/legal-update'
      legalUpdateUrl.search = ''
      const docs: string[] = []
      if (currentVersions.cgu && majorBumped(acceptedCguVersion, currentVersions.cgu)) {
        docs.push('cgu')
      }
      if (
        currentVersions.confidentialite &&
        majorBumped(acceptedConfVersion, currentVersions.confidentialite)
      ) {
        docs.push('conf')
      }
      if (docs.length > 0) {
        legalUpdateUrl.searchParams.set('docs', docs.join(','))
      }
      return NextResponse.redirect(legalUpdateUrl)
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
        secure: process.env.NODE_ENV === 'production',
      })
    }
  }

  response.headers.set(REQUEST_ID_HEADER, requestId)
  // Propagation vers les Server Components via headers() (mécanisme Next.js x-middleware-request-*)
  response.headers.set(`x-middleware-request-${REQUEST_ID_HEADER}`, requestId)

  // ─── Preview noindex (story 9.6) ──────────────────────────
  if (isPagesDev) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }

  // ─── Security headers (story 9.4) ─────────────────────────
  const skipSecurityHeaders = SECURITY_HEADERS_EXEMPT.some(
    (p) => pathname === p || pathname.startsWith(p + '/'),
  )

  if (!skipSecurityHeaders) {
    // Nonce CSP par requête — propagé vers Server Components via x-middleware-request-*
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
      // interest-cohort / browsing-topics retirés : non reconnus → warning console.
      'camera=(), microphone=(self), geolocation=(self), payment=()',
    )
  }

  return response
}

export const config = {
  matcher: [
    // Tout sauf assets statiques, images optimisées et favicon
    '/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|sw.js).*)',
  ],
}
