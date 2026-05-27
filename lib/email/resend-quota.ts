import { getCloudflareContext } from '@opennextjs/cloudflare'
import { format } from 'date-fns'
import { getEnv } from '@/lib/env'

/** Limites quotidiennes par plan Resend (avec marge de sécurité de 5 %).
 *
 * Sources : https://resend.com/pricing
 *   trial   →  50 emails/j
 *   free    → 100 emails/j
 *   pro     → 50 000 emails/j
 *   premium → 1 000 000 emails/j
 *
 * On conserve 5 % de marge pour éviter de toucher la limite dure.
 */
const DAILY_LIMITS: Record<string, number> = {
  trial: 47, // 50 × 0.95
  free: 95, // 100 × 0.95
  pro: 47500, // 50 000 × 0.95
  premium: 950000, // 1 000 000 × 0.95
}

// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
const FALLBACK_DAILY_LIMIT = DAILY_LIMITS.trial!

function getDailyLimit(): number {
  try {
    const plan = getEnv().RESEND_PLAN
    return DAILY_LIMITS[plan] ?? FALLBACK_DAILY_LIMIT
  } catch {
    // Fallback conservateur si env non disponible (ex. build SSG)
    return FALLBACK_DAILY_LIMIT
  }
}

interface MinimalKV {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

function getKV(): MinimalKV | null {
  try {
    return (getCloudflareContext().env as { RATE_LIMIT_KV?: MinimalKV }).RATE_LIMIT_KV ?? null
  } catch {
    return null
  }
}

export async function checkAndIncrementResendQuota(): Promise<boolean> {
  try {
    const kv = getKV()
    if (!kv) {
      // En dev/test (pas de KV) : autoriser l'envoi
      return true
    }

    const key = `resend:daily:count:${format(new Date(), 'yyyy-MM-dd')}`

    const current = await kv.get(key)
    const count = current ? parseInt(current, 10) : 0

    if (count >= getDailyLimit()) return false

    await kv.put(key, String(count + 1), { expirationTtl: 25 * 3600 }) // TTL 25h
    return true
  } catch {
    // En cas d'erreur KV : autoriser l'envoi (fail-open)
    return true
  }
}
