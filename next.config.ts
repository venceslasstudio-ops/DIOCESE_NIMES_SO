import { withPayload } from '@payloadcms/next/withPayload'
import withBundleAnalyzer from '@next/bundle-analyzer'
import withSerwistInit from '@serwist/next'
import { withSentryConfig } from '@sentry/nextjs'
import type { NextConfig } from 'next'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SENTRY_ENABLED = process.env.SENTRY_ENABLED === 'true'

const withSerwist = withSerwistInit({
  swSrc: 'app/sw.ts',
  swDest: 'public/sw.js',
  disable: process.env.NODE_ENV === 'development',
  reloadOnOnline: false,
})

const FRONTEND_CACHE = 'public, s-maxage=60, stale-while-revalidate=600'

// Preconnect origins for early-hint Link headers
const _supabaseRaw = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const _supabaseOrigin = (() => {
  try {
    return _supabaseRaw ? new URL(_supabaseRaw).origin : ''
  } catch {
    return ''
  }
})()
const PRECONNECT_LINK_HEADER = [
  '<https://fonts.gstatic.com>; rel=preconnect; crossorigin=anonymous',
  '<https://fonts.googleapis.com>; rel=preconnect; crossorigin=anonymous',
  ...(_supabaseOrigin ? [`<${_supabaseOrigin}>; rel=preconnect; crossorigin=anonymous`] : []),
].join(', ')

const SECURITY_HEADERS = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
  { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  {
    key: 'Permissions-Policy',
    // interest-cohort / browsing-topics retirés : non reconnus → warning console.
    value: 'camera=(), microphone=(self), geolocation=(self), payment=()',
  },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'Origin-Agent-Cluster', value: '?1' },
  { key: 'Reporting-Endpoints', value: 'csp-endpoint="/api/csp-report"' },
]

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  // Next 15.3+ block cross-origin dev requests by default. Without this,
  // accessing the dev server from a LAN IP (typically a phone on the same
  // wifi pointing at http://192.168.x.x:3000) fails to load async webpack
  // chunks with "undefined is not an object (originalFactory.call)", which
  // the (frontend) error boundary surfaces as "Une erreur est survenue".
  // Whitelisting all private-network ranges keeps real-device testing
  // working in dev without weakening anything in production builds.
  allowedDevOrigins: ['localhost', '127.0.0.1', '192.168.*.*', '10.*.*.*'],
  // pino & pino-pretty must not be bundled by Next — pino-pretty spawns a
  // worker_thread and Next's bundling rewrites pino's require paths, which
  // breaks worker module resolution (`Cannot find module '.next/server/
  // vendor-chunks/lib/worker.js'`). Excluding them keeps require() resolving
  // against the real node_modules tree.
  serverExternalPackages: [
    'pino',
    'pino-pretty',
    'pino-worker',
    'thread-stream',
    '@logtail/node',
    '@logtail/core',
    // Heavy deps externalized to keep Worker bundle under 64 MiB uncompressed
    // (Workers Paid hard limit). Each saves ≈ 2-21 MiB. cf. build #8 (75 MiB → fail).
    'openpgp',
    'jsdom',
    'linkedom',
    '@react-pdf/renderer',
    '@react-pdf/pdfkit',
    '@react-pdf/reconciler',
    '@react-pdf/layout',
    'puppeteer',
    'puppeteer-core',
    'pdf-parse',
    '@opentelemetry/api',
    '@opentelemetry/core',
    '@opentelemetry/resources',
    '@opentelemetry/sdk-trace-base',
    '@opentelemetry/instrumentation',
    '@opentelemetry/semantic-conventions',
  ],
  experimental: {
    reactCompiler: false,
    viewTransition: true,
    optimizeCss: true,
    // Tree-shake les barrel imports lourds (lucide-react ≈ -30 KB gzip,
    // Radix ≈ -10 KB) au lieu de charger toute la lib.
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-alert-dialog',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-select',
      '@radix-ui/react-checkbox',
      '@radix-ui/react-switch',
      '@radix-ui/react-slider',
      '@radix-ui/react-label',
      '@radix-ui/react-slot',
      'date-fns',
    ],
    // Cache RSC payloads client-side: navigating back to a recently-visited
    // tab becomes instant instead of refetching the server payload.
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  headers() {
    return Promise.resolve([
      {
        source: '/:path*',
        headers: SECURITY_HEADERS,
      },
      {
        // Early-hint preconnect pour les ressources critiques (fonts Google, Supabase)
        source: '/((?!admin|api|_next|icons|images).*)',
        headers: [{ key: 'Link', value: PRECONNECT_LINK_HEADER }],
      },
      {
        source: '/((?!admin|api|_next).*)',
        headers: [{ key: 'Cache-Control', value: FRONTEND_CACHE }],
      },
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/icons/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000',
          },
        ],
      },
      {
        source: '/images/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000',
          },
        ],
      },
      {
        source: '/api/auth/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, private',
          },
        ],
      },
      {
        source: '/api/aelf/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=86400, stale-while-revalidate=604800',
          },
        ],
      },
    ])
  },
  webpack: (
    config: {
      cache?: unknown
      resolve?: {
        fallback?: Record<string, false | string | string[]>
        alias?: Record<string, string | false>
      }
    },
    { isServer, dev }: { isServer: boolean; dev: boolean },
  ) => {
    if (dev && config.cache && typeof config.cache === 'object') {
      config.cache = { type: 'memory' }
    }

    if (!isServer) {
      config.resolve ??= {}
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        'fs/promises': false,
        stream: false,
        crypto: false,
        path: false,
      }
    }

    // Quand SENTRY_ENABLED=false, alias tous les @sentry/* vers un stub no-op
    // pour évacuer ~10 MiB de SDK + OpenTelemetry du bundle Worker (limite
    // CF Workers Paid = 10 MiB compressed). Cf. build #8 fail à 13 MiB gzip.
    if (!SENTRY_ENABLED) {
      const stubPath = path.resolve(__dirname, 'lib/sentry/stub.ts')
      config.resolve ??= {}
      config.resolve.alias = {
        ...config.resolve.alias,
        '@sentry/nextjs': stubPath,
        '@sentry/cloudflare': stubPath,
        '@sentry/vercel-edge': stubPath,
        '@sentry/node': stubPath,
        '@sentry/browser': stubPath,
        '@sentry/core': stubPath,
      }
    }

    // Alias prettier vers un empty module — @react-email/render le tire pour
    // pretty-printer le HTML d'email, fonctionnalité inutile au runtime
    // (≈ 270 KiB économisés dans le bundle Worker).
    config.resolve ??= {}
    config.resolve.alias = {
      ...config.resolve.alias,
      prettier: path.resolve(__dirname, 'lib/stubs/empty.ts'),
      'prettier/standalone': path.resolve(__dirname, 'lib/stubs/empty.ts'),
    }

    return config
  },
}

const analyzer = withBundleAnalyzer({ enabled: process.env.ANALYZE === 'true' })

const sentryBuildOptions = {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI || !process.env.SENTRY_AUTH_TOKEN,
  hideSourceMaps: true,
  disableLogger: true,
  tunnelRoute: '/monitoring/tunnel',
  widenClientFileUpload: true,
  // Réduit drastiquement le bundle Worker en stoppant la génération de
  // sourcemaps (gain ≈ 20-30 MiB uncompressed). Workers Paid limite 64 MiB
  // uncompressed / 10 MiB gzip ; sans ce flag, on dépasse (cf. build #7).
  // À reconsidérer pour Sentry Issue mapping en prod stable.
  sourcemaps: { disable: true },
}

const finalNextConfig = withPayload(withSerwist(analyzer(nextConfig)), {
  devBundleServerPackages: false,
})

// Bypass total de Sentry si SENTRY_ENABLED=false (cas staging tant qu'on n'a
// pas de DSN). Évite le bundle du SDK Sentry full + ses dépendances Edge.
export default process.env.SENTRY_ENABLED === 'true'
  ? withSentryConfig(finalNextConfig, sentryBuildOptions)
  : finalNextConfig
