import 'server-only'

import pLimit from 'p-limit'

const CONCURRENCY_LIMIT = 100
const QUEUE_LIMIT = 200

export const pushSendLimit = pLimit(CONCURRENCY_LIMIT)

export function getInflightCount(): number {
  return pushSendLimit.activeCount
}

export function getQueueSize(): number {
  return pushSendLimit.pendingCount
}

export async function withConcurrencyGuard<T>(fn: () => Promise<T>): Promise<T> {
  return pushSendLimit(fn)
}

export function isOverloaded(): boolean {
  return pushSendLimit.pendingCount >= QUEUE_LIMIT
}
