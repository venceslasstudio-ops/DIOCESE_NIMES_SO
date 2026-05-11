import 'server-only'

import { createHmac, timingSafeEqual } from 'node:crypto'

import { getEnv } from '@/lib/env'

const TOKEN_TTL_SECONDS = 24 * 3600

export function makeValidationToken(
  runId: number,
  userId: number,
  action: 'validate' | 'cancel',
): string {
  const secret = getEnv().DIGEST_VALIDATION_TOKEN_SECRET
  const exp = Math.floor((Date.now() + TOKEN_TTL_SECONDS * 1000) / 1000)
  const payload = `${String(runId)}:${String(userId)}:${action}:${String(exp)}`
  const sig = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${String(exp)}.${sig}`
}

export function verifyValidationToken(
  token: string,
  runId: number,
  userId: number,
  action: 'validate' | 'cancel',
): boolean {
  if (!token.includes('.')) return false
  const dotIdx = token.indexOf('.')
  const expStr = token.slice(0, dotIdx)
  const sig = token.slice(dotIdx + 1)
  const exp = Number(expStr)
  if (!Number.isFinite(exp) || Date.now() / 1000 > exp) return false

  const secret = getEnv().DIGEST_VALIDATION_TOKEN_SECRET
  const expected = createHmac('sha256', secret)
    .update(`${String(runId)}:${String(userId)}:${action}:${String(exp)}`)
    .digest('base64url')

  try {
    return timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  } catch {
    return false
  }
}

export function makeValidationUrl(
  base: string,
  runId: number,
  userId: number,
  action: 'validate' | 'cancel',
): string {
  const token = makeValidationToken(runId, userId, action)
  return new URL(
    `/api/digest/${action}?runId=${String(runId)}&token=${encodeURIComponent(token)}`,
    base,
  ).toString()
}
