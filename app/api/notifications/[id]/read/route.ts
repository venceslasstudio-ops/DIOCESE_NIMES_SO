import { revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { markNotificationRead } from '@/lib/notifications/queries'

export const dynamic = 'force-dynamic'

interface Params {
  params: Promise<{ id: string }>
}

/**
 * POST /api/notifications/[id]/read
 *
 * Marque une notification comme lue (auth + ownership requis).
 */
export async function POST(req: NextRequest, { params }: Params) {
  const origin = req.headers.get('origin')
  if (origin !== getEnv().NEXT_PUBLIC_SITE_URL) {
    return NextResponse.json(
      { error: 'Origin invalide' },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  const { id: idRaw } = await params
  const id = Number(idRaw)
  if (Number.isNaN(id)) {
    return NextResponse.json(
      { error: 'ID invalide' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  try {
    const payload = await getPayload({ config })
    const result = await markNotificationRead(payload, { userId: user.id, notificationId: id })

    if (result === 'not-found') {
      return NextResponse.json(
        { error: 'Notification introuvable' },
        { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }

    if (result === 'forbidden') {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
      )
    }

    if (result === 'already-read') {
      return NextResponse.json({ ok: true, alreadyRead: true })
    }

    logger.info({ userId: user.id, notificationId: id }, 'notification.read')

    // Invalide le badge cloche caché de l'espace contributeur.
    revalidateTag(`c-alerts-${String(user.id)}`)

    return NextResponse.json({ ok: true })
  } catch (err) {
    logger.error(
      {
        op: 'notification.read',
        userId: user.id,
        id,
        err: err instanceof Error ? err.message : String(err),
      },
      'notification.read.error',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
