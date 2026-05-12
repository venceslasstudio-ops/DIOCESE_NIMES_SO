import { withPayload } from '@payloadcms/next/withPayload'
import withBundleAnalyzer from '@next/bundle-analyzer'
import withSerwistInit from '@serwist/next'
import type { NextConfig } from 'next'

const withSerwist = withSerwistInit({
  swSrc: 'app/sw.ts',
  swDest: 'public/sw.js',
  disable: process.env.NODE_ENV === 'development',
  reloadOnOnline: false,
})

const FRONTEND_CACHE = 'public, s-maxage=60, stale-while-revalidate=600'

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  // pino & pino-pretty must not be bundled by Next — pino-pretty spawns a
  // worker_thread and Next's bundling rewrites pino's require paths, which
  // breaks worker module resolution (`Cannot find module '.next/server/
  // vendor-chunks/lib/worker.js'`). Excluding them keeps require() resolving
  // against the real node_modules tree.
  serverExternalPackages: ['pino', 'pino-pretty', 'pino-worker', 'thread-stream'],
  experimental: {
    reactCompiler: false,
    viewTransition: true,
  },
  images: {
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
        source: '/((?!admin|api|_next).*)',
        headers: [{ key: 'Cache-Control', value: FRONTEND_CACHE }],
      },
    ])
  },
  webpack: (
    config: { resolve?: { fallback?: Record<string, false | string | string[]> } },
    { isServer }: { isServer: boolean },
  ) => {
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
    return config
  },
}

const analyzer = withBundleAnalyzer({ enabled: process.env.ANALYZE === 'true' })

export default withPayload(withSerwist(analyzer(nextConfig)), {
  devBundleServerPackages: false,
})
