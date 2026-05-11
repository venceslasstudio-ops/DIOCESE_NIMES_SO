import 'server-only'

import { timingSafeEqual } from 'crypto'

import { getEnv } from '@/lib/env'

export function getCronToken(): string | undefined {
  return getEnv().CRON_INTERNAL_TOKEN
}

export function verifyCronToken(authHeader: string | null): boolean {
  const expected = getCronToken()
  if (!expected) return false
  if (!authHeader?.startsWith('Bearer ')) return false
  const provided = authHeader.slice(7)
  if (provided.length !== expected.length) return false
  try {
    return timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
  } catch {
    return false
  }
}
