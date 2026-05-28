import type { NextConfig } from 'next'

/**
 * Config Next.js minimaliste pour le walking skeleton paroissien.
 * Sera enrichie au fur et à mesure des migrations de routes du repo principal.
 */
const nextConfig: NextConfig = {
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
  experimental: {
    optimizeCss: true,
  },
}

export default nextConfig
