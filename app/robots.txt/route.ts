import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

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

export function GET() {
  const start = Date.now()
  try {
    const env = getEnv()
    const isProd = env.NEXT_PUBLIC_ENVIRONMENT === 'production'
    const baseUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')

    const body = buildRobotsTxt(baseUrl, isProd)

    logger.debug(
      { type: 'robots', allowAll: isProd, durationMs: Date.now() - start },
      'sitemap.generated',
    )

    return new Response(body, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err)
    logger.warn({ type: 'robots', error }, 'sitemap.failed')
    return new Response('User-agent: *\nDisallow: /\n', {
      status: 500,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }
}
