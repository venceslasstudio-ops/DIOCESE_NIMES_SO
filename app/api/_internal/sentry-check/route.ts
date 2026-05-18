import { NextResponse } from 'next/server'
import { getEnv } from '@/lib/env'

export const dynamic = 'force-dynamic'

/**
 * Route interne pour vérifier que Sentry capture bien les erreurs.
 * Gated par header secret ; désactivée en production.
 */
export async function GET(request: Request) {
  const env = await Promise.resolve(getEnv())
  if (!env.SENTRY_ENABLED || env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available' }, { status: 403 })
  }

  const secret = request.headers.get('x-sentry-check')
  if (secret !== 'sentry-check-secret-2026') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  throw new Error('Sentry check — intentional error for smoke test')
}
