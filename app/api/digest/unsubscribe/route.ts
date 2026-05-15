import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { verifyUnsubscribeToken } from '@/lib/notifications/render-digest'
import { logger } from '@/lib/logger'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') ?? ''
  const userId = req.nextUrl.searchParams.get('userId') ?? ''
  const weekISO = req.nextUrl.searchParams.get('weekISO') ?? ''
  const numericUserId = Number(userId)

  if (!token || !Number.isFinite(numericUserId) || !/^\d{4}-W\d{2}$/.test(weekISO)) {
    return htmlResponse('Lien de désabonnement invalide.', 400)
  }

  if (!verifyUnsubscribeToken(token, numericUserId, weekISO)) {
    return htmlResponse('Lien de désabonnement invalide ou expiré.', 403)
  }

  try {
    const payload = await getPayload({ config })
    const existing = await findUser(payload as unknown as UnsubscribePayload, numericUserId)
    if (!existing) return htmlResponse('Utilisateur introuvable.', 404)

    const notifPrefs = disableDigestPrefs((existing as Record<string, unknown>).notifPrefs)
    await (payload as unknown as UnsubscribePayload).update({
      collection: 'utilisateurs',
      id: numericUserId,
      data: { emailDigestOptIn: false, notifPrefs },
      overrideAccess: true,
    })

    logger.info({ userId: numericUserId, weekISO, op: 'digest.unsubscribe' }, 'digest.unsubscribe')
    return htmlResponse('Vous êtes désabonné du digest hebdomadaire.')
  } catch (err) {
    logger.error(
      { err, userId: numericUserId, weekISO, op: 'digest.unsubscribe' },
      'digest.unsubscribe failed',
    )
    return htmlResponse('Erreur interne. Réessayez plus tard.', 500)
  }
}

interface UnsubscribePayload {
  find: (args: Record<string, unknown>) => Promise<{ docs: unknown[] }>
  update: (args: Record<string, unknown>) => Promise<unknown>
}

async function findUser(payload: UnsubscribePayload, id: number) {
  const result = await payload.find({
    collection: 'utilisateurs',
    where: { id: { equals: id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return result.docs[0] ?? null
}

function disableDigestPrefs(value: unknown): Record<string, unknown> {
  const prefs: Record<string, unknown> =
    value && typeof value === 'object' ? { ...(value as Record<string, unknown>) } : { version: 2 }
  const currentDigest =
    prefs.digestEmail && typeof prefs.digestEmail === 'object'
      ? (prefs.digestEmail as Record<string, unknown>)
      : {}
  return {
    ...prefs,
    digestEmail: {
      ...currentDigest,
      enabled: false,
      weekday: currentDigest.weekday ?? 'wednesday',
    },
  }
}

function htmlResponse(message: string, status = 200): NextResponse {
  return new NextResponse(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Digest</title></head><body><main><h1>${escapeHtml(message)}</h1><p><a href="/parametres/notifications">Gérer mes préférences</a></p></main></body></html>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'private, no-store',
      },
    },
  )
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"]/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char] ?? char,
  )
}
