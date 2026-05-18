import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const RATE_LIMIT = { limit: 10, windowSeconds: 60, prefix: 'install_dismiss' }
const COOKIE_NAME = 'iosInstallPromptDismissedAt'
const COOKIE_MAX_AGE = 14 * 24 * 60 * 60 // 14 days in seconds

/**
 * POST /api/install-prompt/dismiss
 *
 * Sets the 14-day dismiss cookie and, for authenticated users,
 * persists the timestamp in utilisateurs.iosInstallDismissedAt.
 * Verifies Origin header to prevent CSRF.
 */
export async function POST(req: NextRequest) {
  // CSRF: check Origin matches host
  const origin = req.headers.get('origin')
  const host = req.headers.get('host')
  if (origin && host) {
    try {
      const originHost = new URL(origin).host
      if (originHost !== host) {
        return NextResponse.json({ error: 'Origin non autorisé' }, { status: 403 })
      }
    } catch {
      return NextResponse.json({ error: 'Origin invalide' }, { status: 403 })
    }
  }

  const now = new Date()
  const nowIso = now.toISOString()

  // Persist server-side for authenticated users
  const user = await getCurrentUser()

  if (user) {
    const rl = await checkKVRateLimit(
      String(user.id),
      RATE_LIMIT.limit,
      RATE_LIMIT.windowSeconds,
      RATE_LIMIT.prefix,
    )
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
      )
    }

    try {
      const payload = await getPayload({ config })
      await payload.update({
        collection: 'utilisateurs',
        id: user.id,
        data: { iosInstallDismissedAt: nowIso },
        overrideAccess: true,
      })
      logger.info({ userId: user.id, op: 'install.prompt.dismissed' }, 'Install prompt dismissed')
    } catch (err) {
      logger.error(
        { userId: user.id, err: err instanceof Error ? err.message : String(err) },
        'install.dismiss: save failed',
      )
      // Non-fatal: still set the cookie
    }
  }

  const res = NextResponse.json({ ok: true, dismissedAt: nowIso })
  res.cookies.set(COOKIE_NAME, nowIso, {
    maxAge: COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
    httpOnly: false, // must be readable by JS (AC-6)
    secure: process.env.NODE_ENV === 'production',
  })
  return res
}
