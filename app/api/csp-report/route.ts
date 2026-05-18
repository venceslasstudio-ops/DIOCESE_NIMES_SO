import type { NextRequest } from 'next/server'
import * as Sentry from '@sentry/nextjs'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

interface CspReportLegacy {
  'csp-report'?: {
    'document-uri'?: string
    referrer?: string
    'blocked-uri'?: string
    'violated-directive'?: string
    'original-policy'?: string
    'source-file'?: string
    'line-number'?: number
    'column-number'?: number
  }
}

interface CspReportModern {
  type?: string
  url?: string
  body?: {
    blockedURL?: string
    disposition?: string
    documentURL?: string
    effectiveDirective?: string
    lineNumber?: number
    columnNumber?: number
    sourceFile?: string
    statusCode?: number
  }
}

function getClientIP(request: NextRequest): string {
  return request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? '127.0.0.1'
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIP(request)
    const rateLimit = await checkKVRateLimit(ip, 60, 60, 'csp-report')
    if (!rateLimit.allowed) {
      return new Response(null, { status: 204 })
    }

    let directive: string | undefined
    let blockedUri: string | undefined
    let sourceFile: string | undefined
    let lineNumber: number | undefined

    const contentType = request.headers.get('content-type') ?? ''
    if (contentType.includes('application/reports+json')) {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
      const payload = (await request.json()) as CspReportModern[]
      const first = payload[0]
      if (first?.body) {
        directive = first.body.effectiveDirective
        blockedUri = first.body.blockedURL
        sourceFile = first.body.sourceFile
        lineNumber = first.body.lineNumber
      }
    } else {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
      const payload = (await request.json()) as CspReportLegacy
      const report = payload['csp-report']
      if (report) {
        directive = report['violated-directive']
        blockedUri = report['blocked-uri']
        sourceFile = report['source-file']
        lineNumber = report['line-number']
      }
    }

    if (!directive && !blockedUri) {
      logger.warn({ msg: 'CSP report vide ou malformé' })
      return new Response(null, { status: 204 })
    }

    // Dédup KV : 1 log/min/(directive, blocked-uri). Stateless-safe (cf. CLAUDE.md).
    const dedupKey = `${directive ?? 'unknown'}|${blockedUri ?? 'unknown'}`
    const dedup = await checkKVRateLimit(dedupKey, 1, 60, 'csp-dedup')
    if (dedup.allowed) {
      logger.warn({
        msg: 'CSP violation',
        security: { csp: { violation: { directive, blockedUri, sourceFile, lineNumber } } },
      })
      Sentry.captureMessage('CSP violation', {
        level: 'warning',
        tags: { category: 'csp-violation' },
        extra: { directive, blockedUri, sourceFile, lineNumber, ip },
      })
    }
  } catch {
    logger.warn({ msg: 'CSP report parsing error' })
  }

  return new Response(null, { status: 204 })
}
