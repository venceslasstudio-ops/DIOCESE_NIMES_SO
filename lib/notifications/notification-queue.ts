import 'server-only'

import { logger } from '@/lib/logger'
import { getEnv } from '@/lib/env'

export interface NotificationPayload {
  type: 'annonce' | 'vie_paroisse' | 'homélie' | 'homelie' | 'événement' | 'mission_nouvelle'
  /** Slugs des paroisses destinataires (optionnel si targetParoisseId fourni). */
  targetParoisses?: string[]
  title: string
  body: string
  url: string
  annonceId?: string
  imageUrl?: string
  /** Données additionnelles mission — embarquées dans le push payload. */
  data?: Record<string, unknown>
  /** Identifiant de paroisse (relation Payload) — filtrage côté dispatcher. */
  targetParoisseId?: number | { id?: number; slug?: string } | null
  /** Clé de préférence de notification (ex: 'benevolat') — filtrage côté dispatcher. */
  targetNotifPref?: string
}

function getInternalApiUrl(): string {
  const env = getEnv()
  return env.SITE_URL ?? env.NEXT_PUBLIC_SITE_URL
}

function getCronToken(): string | undefined {
  return getEnv().CRON_INTERNAL_TOKEN
}

export async function enqueueNotification(payload: NotificationPayload): Promise<void> {
  const siteUrl = getInternalApiUrl()
  const token = getCronToken()

  if (!token) {
    logger.warn(
      { op: 'enqueueNotification', reason: 'missing_cron_token' },
      'CRON_INTERNAL_TOKEN manquant — push ignoré',
    )
    return
  }

  const pushPayload = {
    payload: {
      title: payload.title,
      body: payload.body,
      icon: payload.imageUrl ?? '/icons/192.png',
      badge: '/icons/badge-72.png',
      data: {
        url: payload.url,
        ...(payload.data ?? {}),
      },
    },
    targets: {
      paroisseSlugs: payload.targetParoisses,
      notifPref: payload.targetNotifPref,
    },
    type: payload.type,
  }

  try {
    const res = await fetch(`${siteUrl}/api/push/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(pushPayload),
    })

    if (!res.ok) {
      const body = await res.text().catch(() => 'unknown')
      logger.warn(
        { op: 'enqueueNotification', status: res.status, body: body.slice(0, 500) },
        'enqueueNotification: /api/push/send a retourné une erreur',
      )
    } else {
      logger.info(
        {
          op: 'enqueueNotification',
          payloadType: payload.type,
          paroisses: payload.targetParoisses,
        },
        'enqueueNotification: push envoyé',
      )
    }
  } catch (err) {
    logger.error(
      { op: 'enqueueNotification', err: err instanceof Error ? err.message : String(err) },
      'enqueueNotification: fetch /api/push/send failed',
    )
  }
}
