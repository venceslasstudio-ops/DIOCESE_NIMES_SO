import { createHmac, timingSafeEqual, createHash } from 'crypto'

import { getEnv } from '@/lib/env'

export function makeConfirmToken(email: string, subscribedAt: Date): string {
  const secret = getEnv().NEWSLETTER_TOKEN_SECRET
  return createHmac('sha256', secret)
    .update(`${email.toLowerCase()}:${subscribedAt.toISOString()}`)
    .digest('hex')
    .slice(0, 24)
}

export function verifyConfirmToken(token: string, email: string, subscribedAt: Date): boolean {
  const expected = makeConfirmToken(email, subscribedAt)
  if (expected.length !== token.length) return false
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token))
}

export function isTokenExpired(subscribedAt: Date): boolean {
  return Date.now() - subscribedAt.getTime() > 24 * 3600 * 1000
}

export function hashIp(ip: string): string {
  const salt = getEnv().NEWSLETTER_IP_SALT
  return createHash('sha256')
    .update(salt + ip)
    .digest('hex')
    .slice(0, 24)
}

export function hashEmailForLog(email: string): string {
  return createHash('sha256').update(email.toLowerCase()).digest('hex').slice(0, 12)
}
