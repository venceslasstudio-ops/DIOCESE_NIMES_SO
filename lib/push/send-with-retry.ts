import 'server-only'

import {
  sendPush,
  type PushSubscription,
  type PushNotificationPayload,
  type SendPushResult,
} from './send-push'

export interface SendWithRetryOptions {
  maxRetries?: number
}

const DEFAULT_MAX_RETRIES = 3
const BACKOFF_DELAYS_MS = [1_000, 4_000, 16_000]

function jitter(delay: number): number {
  const factor = 0.8 + Math.random() * 0.4 // ±20%
  return Math.round(delay * factor)
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function sendPushWithRetry(
  subscription: PushSubscription,
  payload: PushNotificationPayload,
  opts: SendWithRetryOptions = {},
): Promise<SendPushResult> {
  const maxRetries = opts.maxRetries ?? DEFAULT_MAX_RETRIES
  let lastResult: SendPushResult | undefined

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const result = await sendPush(subscription, payload)
    lastResult = result

    if (result.ok) {
      return { ...result, retries: attempt }
    }

    if (!result.retriable || attempt >= maxRetries) {
      return { ...result, retries: attempt }
    }

    let delayMs: number
    if (result.retryAfter !== undefined && result.retryAfter > 0) {
      delayMs = jitter(Math.min(result.retryAfter * 1000, 60_000))
    } else {
      const baseDelay = BACKOFF_DELAYS_MS[attempt] ?? BACKOFF_DELAYS_MS.at(-1) ?? 16_000
      delayMs = jitter(baseDelay)
    }
    await sleep(delayMs)
  }

  return lastResult ?? { ok: false, reason: 'network', retriable: true }
}
