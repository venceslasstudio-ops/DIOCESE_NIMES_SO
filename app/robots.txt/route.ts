import { headers } from 'next/headers'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const PAGES_DEV_SUFFIX = '.pages.dev'

const BLOCKED_USER_AGENTS = [
  'GPTBot',
  'ClaudeBot',
  'anthropic-ai',
  'Google-Extended',
  'CCBot',
  'PerplexityBot',
]

function buildRobotsTxt(baseUrl: string, allowAll: boolean): string {
  if (!allowAll) {
    return 'User-agent: *\nDisallow: /\n'
  }

  const lines: string[] = ['User-agent: *', 'Allow: /']

  const disallows = [
    '/admin',
    '/admin-login',
    '/parametres',
    '/notifications',
    '/messagerie',
    '/onboarding',
    '/connexion',
    '/auth',
    '/api',
    '/i/',
    '/dev',
    '/offline',
    '/_next/',
    '/newsletter/desabonne',
    '/newsletter/confirmation-reussie',
    '/newsletter/deja-inscrit',
  ]

  for (const d of disallows) {
    lines.push(`Disallow: ${d}`)
  }

  lines.push('')
  lines.push('# Bots agressifs / IA scrapers')

  for (const ua of BLOCKED_USER_AGENTS) {
    lines.push(`User-agent: ${ua}`)
    lines.push('Disallow: /')
  }

  lines.push('')
  lines.push(`Sitemap: ${baseUrl}/sitemap.xml`)

  return lines.join('\n') + '\n'
}

export async function GET() {
  const start = Date.now()
  try {
    const env = getEnv()
    const reqHeaders = await headers()
    const host = reqHeaders.get('host') ?? ''
    const isPagesDev = host.endsWith(PAGES_DEV_SUFFIX)
    const isCanonical = host === env.NEXT_PUBLIC_CANONICAL_HOST
    const isProdEnv = env.NEXT_PUBLIC_ENVIRONMENT === 'production'
    // Autoriser l'indexation UNIQUEMENT sur le domaine canonique en production
    const allowAll = isProdEnv && isCanonical && !isPagesDev
    const baseUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

    const body = buildRobotsTxt(baseUrl, allowAll)

    logger.debug(
      { type: 'robots', allowAll, host, durationMs: Date.now() - start },
      'robots.generated',
    )

    const responseHeaders: Record<string, string> = {
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    }
    if (!allowAll) {
      responseHeaders['X-Robots-Tag'] = 'noindex, nofollow'
    }

    return new Response(body, {
      status: 200,
      headers: responseHeaders,
    })
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err)
    logger.warn({ type: 'robots', error }, 'robots.failed')
    return new Response('User-agent: *\nDisallow: /\n', {
      status: 500,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  }
}
