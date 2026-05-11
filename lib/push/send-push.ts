import 'server-only'

import webpush from 'web-push'

import { logger } from '@/lib/logger'
import { getVapidKeys } from '@/lib/push/vapid'

export interface PushSubscription {
  endpoint: string
  keys: {
    p256dh: string
    auth: string
  }
}

export interface PushNotificationPayload {
  title: string
  body: string
  icon?: string
  badge?: string
  vibrate?: number[]
  data?: Record<string, unknown>
  silent?: boolean
}

export type SendPushResult =
  | { ok: true; statusCode: number; retries?: number }
  | {
      ok: false
      reason:
        | 'expired'
        | 'invalid'
        | 'rate-limited'
        | 'network'
        | 'payload-too-large'
        | 'server-error'
      statusCode?: number
      retriable: boolean
      retryAfter?: number
      retries?: number
    }

let vapidConfigured: boolean | null = null

function ensureVapidConfigured(): boolean {
  if (vapidConfigured === null) {
    try {
      const keys = getVapidKeys()
      webpush.setVapidDetails(keys.subject, keys.publicKey, keys.privateKey)
      vapidConfigured = true
    } catch {
      vapidConfigured = false
    }
  }
  return vapidConfigured
}

const SEND_TIMEOUT_MS = 10_000

function extractRetryAfter(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined
  const maybeHeaders = (err as Record<string, unknown>).headers
  if (!maybeHeaders) return undefined

  let value: string | null = null
  if (typeof (maybeHeaders as { get?: (name: string) => string | null }).get === 'function') {
    value = (maybeHeaders as { get: (name: string) => string | null }).get('retry-after')
  } else if (typeof maybeHeaders === 'object') {
    const h = maybeHeaders as Record<string, string>
    value = h['retry-after'] ?? h['Retry-After'] ?? null
  }

  if (!value) return undefined
  const parsed = parseInt(value, 10)
  return Number.isNaN(parsed) ? undefined : parsed
}

function mapWebPushError(err: unknown): SendPushResult {
  if (err && typeof err === 'object' && 'statusCode' in err) {
    const statusCode = (err as { statusCode: number }).statusCode
    const retryAfter = statusCode === 429 ? extractRetryAfter(err) : undefined
    switch (statusCode) {
      case 404:
      case 410:
        return { ok: false, reason: 'expired', statusCode, retriable: false }
      case 400:
      case 403:
        return { ok: false, reason: 'invalid', statusCode, retriable: false }
      case 413:
        return { ok: false, reason: 'payload-too-large', statusCode, retriable: false }
      case 429:
        return { ok: false, reason: 'rate-limited', statusCode, retriable: true, retryAfter }
      default:
        if (statusCode >= 500) {
          return { ok: false, reason: 'server-error', statusCode, retriable: true }
        }
        return { ok: false, reason: 'network', statusCode, retriable: true }
    }
  }

  if (err instanceof Error) {
    const msg = err.message.toLowerCase()
    if (
      msg.includes('timeout') ||
      msg.includes('econnreset') ||
      msg.includes('enotfound') ||
      msg.includes('econnrefused') ||
      msg.includes('network')
    ) {
      return { ok: false, reason: 'network', retriable: true }
    }
  }

  return { ok: false, reason: 'network', retriable: true }
}

function withAbortableTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      controller.abort()
      const abortErr = new Error('timeout')
      abortErr.name = 'AbortError'
      reject(abortErr)
    }, ms)

    promise.then(
      (val) => {
        clearTimeout(timer)
        resolve(val)
      },
      (reason: unknown) => {
        clearTimeout(timer)
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
        reject(reason)
      },
    )
  })
}

export async function sendPush(
  subscription: PushSubscription,
  payload: PushNotificationPayload,
): Promise<SendPushResult> {
  if (!ensureVapidConfigured()) {
    logger.warn(
      { op: 'push.send', reason: 'vapid_not_configured' },
      'VAPID non configuré — push impossible',
    )
    return { ok: false, reason: 'invalid', retriable: false }
  }

  const pushPayload = JSON.stringify(payload)

  try {
    const result = await withAbortableTimeout(
      webpush.sendNotification(subscription, pushPayload, { timeout: SEND_TIMEOUT_MS }),
      SEND_TIMEOUT_MS,
    )
    return { ok: true, statusCode: result.statusCode }
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, reason: 'network', retriable: true }
    }
    return mapWebPushError(err)
  }
}
