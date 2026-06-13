/**
 * Rate limiting — KV-backed fixed-window counter.
 *
 * ⚠️ Plateforme : l'app tourne désormais sur Vercel (le déploiement
 * Cloudflare Pages est abandonné, cf. décision Vercel free tier). Le binding
 * Cloudflare KV `RATE_LIMIT_KV` n'existe donc plus à l'exécution.
 *
 * Ce module n'importe plus `@cloudflare/next-on-pages` : cet import touchait
 * `process.release` au chargement, ce qui crashait le middleware dans l'Edge
 * Runtime de Vercel (MIDDLEWARE_INVOCATION_FAILED sur toutes les routes).
 *
 * En l'absence de store KV, `checkKVRateLimit` dégrade gracieusement en
 * autorisant toutes les requêtes — comportement identique à ce qu'on avait
 * déjà sur Vercel (le binding CF n'était jamais résolu). Pour réactiver un
 * vrai rate limiting sur Vercel, brancher ici Upstash Redis ou Vercel KV
 * derrière la même interface `MinimalKV`.
 */

export interface RateLimitResult {
  allowed: boolean
  retryAfterSeconds: number
  remaining: number
}

interface MinimalKV {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

// Augmentation de type partagée : conservée pour les helpers serveur (Node
// runtime) qui consultent encore `getRequestContext().env.RATE_LIMIT_KV` et
// dégradent gracieusement (idempotency, quota email, annulation inscription).
// Purement type-only → effacée à la compilation, sans effet runtime (Edge-safe).
declare global {
  interface CloudflareEnv {
    RATE_LIMIT_KV?: MinimalKV
  }
}

/**
 * Résout le store KV disponible à l'exécution. Sur Vercel sans store
 * configuré, renvoie `null` → dégradation gracieuse (toutes requêtes
 * autorisées). Point d'extension : retourner ici un adaptateur Upstash /
 * Vercel KV implémentant `MinimalKV`.
 */
function getKV(): MinimalKV | null {
  return null
}

/**
 * Check and increment rate limit counter for an identifier.
 *
 * @param identifier    Unique key (user_id, IP, etc.)
 * @param limit         Max requests allowed in the window
 * @param windowSeconds Window duration in seconds
 * @param prefix        Optional namespace prefix to avoid collisions
 */
export async function checkKVRateLimit(
  identifier: string,
  limit: number,
  windowSeconds: number,
  prefix = 'rl',
): Promise<RateLimitResult> {
  const kv = getKV()
  if (!kv) {
    return { allowed: true, retryAfterSeconds: 0, remaining: limit }
  }

  const now = Math.floor(Date.now() / 1000)
  const windowKey = Math.floor(now / windowSeconds)
  const key = `${prefix}:${identifier}:${windowKey.toString()}`

  try {
    const raw = await kv.get(key)
    const count = raw ? parseInt(raw, 10) : 0

    if (count >= limit) {
      const resetAt = (windowKey + 1) * windowSeconds
      return {
        allowed: false,
        retryAfterSeconds: resetAt - now,
        remaining: 0,
      }
    }

    await kv.put(key, String(count + 1), {
      expirationTtl: windowSeconds * 2,
    })

    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: limit - count - 1,
    }
  } catch {
    return { allowed: true, retryAfterSeconds: 0, remaining: limit }
  }
}
