import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { pushSubscriptionSchema } from '@/lib/notifications/push-subscribe-schema'
import { hashEndpoint } from '@/lib/push/utils'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { withSpan } from '@/lib/sentry/with-span'

export const dynamic = 'force-dynamic'

/**
 * POST /api/push/subscribe
 * Enregistre ou met à jour la subscription Web Push d'un utilisateur.
 *
 * Auth : getCurrentUser() → 401 si non connecté.
 * Validation : Zod strict sur endpoint + keys.
 * Idempotence : même endpoint → 200 unchanged, différent → 200 updated, nouveau → 201 created.
 * Rate-limit : 5 req / 60 s / userId via KV.
 * CSRF : double vérification Origin === SITE_URL.
 * PII : jamais d'endpoint complet dans les logs — uniquement hash 12 char + prefix 40 char.
 */
export async function POST(req: NextRequest) {
  return withSpan('push.subscribe', 'push.subscription', {}, async () => {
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
    const rateLimit = await checkKVRateLimit(String(user.id), 5, 60, 'push_subscribe')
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

    // ─── Body parsing ───────────────────────────────────────────────────
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Données invalides' },
        { status: 400, headers: { 'Cache-Control': 'no-store, private' } },
      )
    }

    // ─── Zod validation ─────────────────────────────────────────────────
    const parsed = pushSubscriptionSchema.safeParse(body)
    if (!parsed.success) {
      logger.warn(
        {
          op: 'push.subscribe.invalid',
          userId: user.id,
          issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
        },
        'push.subscribe.invalid',
      )
      return NextResponse.json(
        { error: 'Données invalides', issues: parsed.error.issues },
        { status: 400, headers: { 'Cache-Control': 'no-store, private' } },
      )
    }

    const { subscription } = parsed.data
    const endpointHash = await hashEndpoint(subscription.endpoint)

    // ─── Persistance + Idempotence ──────────────────────────────────────
    try {
      const payload = await getPayload({ config })

      const existing =
        typeof user.pushSubscription === 'object' &&
        user.pushSubscription !== null &&
        'endpoint' in user.pushSubscription
          ? (user.pushSubscription as { endpoint: string })
          : null

      if (existing?.endpoint === subscription.endpoint) {
        // Idempotence : même endpoint → rien ne change
        logger.info(
          {
            op: 'push.subscribe',
            userId: user.id,
            action: 'unchanged',
            endpointHash,
          },
          'push.subscribe',
        )
        return NextResponse.json(
          { ok: true, action: 'unchanged' },
          {
            status: 200,
            headers: { 'Cache-Control': 'no-store, private' },
          },
        )
      }

      const action = existing ? 'updated' : 'created'

      if (existing) {
        const oldEndpointHash = await hashEndpoint(existing.endpoint)
        logger.info(
          {
            op: 'push_subscription_replaced',
            userId: user.id,
            oldEndpointHash,
            newEndpointHash: endpointHash,
          },
          'push_subscription_replaced',
        )
      }

      await payload.update({
        collection: 'utilisateurs',
        id: user.id,
        data: {
          pushSubscription: subscription,
        },
        overrideAccess: true,
      })

      logger.info(
        {
          op: 'push.subscribe',
          userId: user.id,
          action,
          endpointHash,
        },
        'push.subscribe',
      )

      return NextResponse.json(
        { ok: true, action },
        {
          status: action === 'created' ? 201 : 200,
          headers: { 'Cache-Control': 'no-store, private' },
        },
      )
    } catch (err) {
      logger.error(
        {
          op: 'push.subscribe.error',
          userId: user.id,
          err: err instanceof Error ? err.message : String(err),
        },
        'push.subscribe.error',
      )
      return NextResponse.json(
        { error: 'Erreur interne' },
        { status: 500, headers: { 'Cache-Control': 'no-store, private' } },
      )
    }
  })
}
