import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { unsubscribeSchema } from '@/lib/notifications/push-subscribe-schema'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { withSpan } from '@/lib/sentry/with-span'

export const dynamic = 'force-dynamic'

/**
 * POST /api/push/unsubscribe
 * Supprime la subscription Web Push d'un utilisateur.
 *
 * Auth : getCurrentUser() → 401 si non connecté.
 * Body optionnel : { endpoint? } — si présent, vérifier qu'il correspond à la subscription stockée (sinon 409).
 * Idempotent : 200 { ok: true } même si l'utilisateur n'avait pas de subscription.
 * Rate-limit : 5 req / 60 s / userId via KV.
 * CSRF : double vérification Origin === SITE_URL.
 */
export async function POST(req: NextRequest) {
  return withSpan('push.unsubscribe', 'push.subscription', {}, async () => {
    // ─── CSRF double vérification ───────────────────────────────────────
    const origin = req.headers.get('origin')
    const env = getEnv()
    const siteUrl = env.NEXT_PUBLIC_SITE_URL
    if (!origin || origin !== siteUrl) {
      return NextResponse.json(
        { error: 'Origin invalide' },
        { status: 403, headers: { 'Cache-Control': 'no-store, private' } },
      )
    }

    // ─── Auth ─────────────────────────────────────────────────────────
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 401, headers: { 'Cache-Control': 'no-store, private' } },
      )
    }

    // ─── Rate Limit ─────────────────────────────────────────────────────
    const rateLimit = await checkKVRateLimit(String(user.id), 5, 60, 'push_unsubscribe')
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes. Réessayez plus tard.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimit.retryAfterSeconds),
            'Cache-Control': 'no-store, private',
          },
        },
      )
    }

    // ─── Body parsing (optionnel) ───────────────────────────────────────
    let body: unknown = {}
    try {
      const text = await req.text()
      if (text) body = JSON.parse(text)
    } catch {
      return NextResponse.json(
        { error: 'Données invalides' },
        { status: 400, headers: { 'Cache-Control': 'no-store, private' } },
      )
    }

    const parsed = unsubscribeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données invalides', issues: parsed.error.issues },
        { status: 400, headers: { 'Cache-Control': 'no-store, private' } },
      )
    }

    const { endpoint } = parsed.data

    // ─── Vérification endpoint si fourni ────────────────────────────────
    const existing =
      typeof user.pushSubscription === 'object' &&
      user.pushSubscription !== null &&
      'endpoint' in user.pushSubscription
        ? (user.pushSubscription as { endpoint: string })
        : null

    if (endpoint && existing && existing.endpoint !== endpoint) {
      return NextResponse.json(
        { error: 'Endpoint mismatch — la subscription ne correspond pas.' },
        { status: 409, headers: { 'Cache-Control': 'no-store, private' } },
      )
    }

    // ─── Idempotent : update pushSubscription à null ──────────────────────
    try {
      const payload = await getPayload({ config })
      await payload.update({
        collection: 'utilisateurs',
        id: user.id,
        data: {
          pushSubscription: null,
        },
        overrideAccess: true,
      })

      logger.info(
        {
          op: 'push.unsubscribe',
          userId: user.id,
        },
        'push.unsubscribe',
      )

      return NextResponse.json(
        { ok: true },
        {
          status: 200,
          headers: { 'Cache-Control': 'no-store, private' },
        },
      )
    } catch (err) {
      logger.error(
        {
          op: 'push.unsubscribe.error',
          userId: user.id,
          err: err instanceof Error ? err.message : String(err),
        },
        'push.unsubscribe.error',
      )
      return NextResponse.json(
        { error: 'Erreur interne' },
        { status: 500, headers: { 'Cache-Control': 'no-store, private' } },
      )
    }
  })
}
