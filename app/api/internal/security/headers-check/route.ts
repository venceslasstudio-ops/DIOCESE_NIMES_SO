import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const EXPECTED_HEADERS = [
  'strict-transport-security',
  'cross-origin-opener-policy',
  'cross-origin-resource-policy',
  'cross-origin-embedder-policy',
  'x-content-type-options',
  'referrer-policy',
  'x-frame-options',
  'permissions-policy',
  'x-dns-prefetch-control',
  'origin-agent-cluster',
  'reporting-endpoints',
]

const CSP_HEADERS = ['content-security-policy', 'content-security-policy-report-only']

export async function GET(request: NextRequest) {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const meta = user.app_metadata as { role?: string } | null
  if (meta?.role !== 'super-admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const origin = request.nextUrl.origin
    const res = await fetch(origin, {
      redirect: 'manual',
      headers: { Accept: 'text/html' },
    })

    const present: Record<string, string | null> = {}
    for (const h of EXPECTED_HEADERS) {
      present[h] = res.headers.get(h) ?? null
    }
    const cspPresent = CSP_HEADERS.some((h) => res.headers.get(h))

    const missing = EXPECTED_HEADERS.filter((h) => !present[h])
    if (!cspPresent) missing.push('content-security-policy(-report-only)')
    const grade =
      missing.length === 0 ? 'A+' : missing.length <= 2 ? 'A' : missing.length <= 4 ? 'B' : 'C'

    logger.info({
      msg: 'Security headers check',
      security: { headers: { grade, missing, total: EXPECTED_HEADERS.length } },
    })

    return NextResponse.json({
      grade,
      present,
      missing,
      totalExpected: EXPECTED_HEADERS.length,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    logger.error({ msg: 'Headers check failed', error: String(err) })
    return NextResponse.json({ error: 'Check failed' }, { status: 500 })
  }
}
