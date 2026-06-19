/**
 * Rate limiting — compteur à fenêtre fixe, adossé au KV store partagé.
 *
 * ⚠️ Plateforme : l'app tourne sur Vercel (le déploiement Cloudflare Pages est
 * abandonné). Le binding Cloudflare KV `RATE_LIMIT_KV` n'existe plus à
 * l'exécution. Le store réel est désormais Upstash Redis (REST), résolu par
 * `lib/kv/store.ts` à partir des variables `UPSTASH_REDIS_REST_*` ou
 * `KV_REST_API_*`.
 *
 * Dégradation gracieuse : sans store configuré (dev local, ou store non
 * provisionné) OU en cas de panne réseau du store, on autorise la requête
 * (fail-open) — on ne bloque jamais un usager légitime à cause du rate
 * limiter lui-même.
 *
 * Ce module reste Edge-safe (utilisé par le middleware) : aucune dépendance
 * Node, le store parle à l'API REST via `fetch`.
 */
import { isKvConfigured, kvIncrWithTtl } from '@/lib/kv/store'

export interface RateLimitResult {
  allowed: boolean
  retryAfterSeconds: number
  remaining: number
}

interface MinimalKV {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

// Augmentation de type conservée pour les helpers serveur (Node runtime) qui
// consultent encore `getRequestContext().env.RATE_LIMIT_KV` et dégradent
// gracieusement (idempotency, quota email, annulation inscription).
// Purement type-only → effacée à la compilation, sans effet runtime (Edge-safe).
declare global {
  interface CloudflareEnv {
    RATE_LIMIT_KV?: MinimalKV
  }
}

/**
 * Vérifie et incrémente le compteur de rate limit pour un identifiant.
 *
 * @param identifier    Clé unique (user_id, IP, etc.)
 * @param limit         Nombre maximum de requêtes autorisées dans la fenêtre
 * @param windowSeconds Durée de la fenêtre en secondes
 * @param prefix        Préfixe de namespace optionnel (évite les collisions)
 */
export async function checkKVRateLimit(
  identifier: string,
  limit: number,
  windowSeconds: number,
  prefix = 'rl',
): Promise<RateLimitResult> {
  // Pas de store configuré → fail-open (comportement identique au dev local).
  if (!isKvConfigured()) {
    return { allowed: true, retryAfterSeconds: 0, remaining: limit }
  }

  const now = Math.floor(Date.now() / 1000)
  const windowKey = Math.floor(now / windowSeconds)
  const key = `${prefix}:${identifier}:${windowKey.toString()}`
  const resetAt = (windowKey + 1) * windowSeconds

  // INCR atomique : la première requête de la fenêtre crée la clé à 1, le TTL
  // (2× la fenêtre) garantit le nettoyage automatique des compteurs périmés.
  const count = await kvIncrWithTtl(key, windowSeconds * 2)

  // Échec réseau / store indisponible → fail-open.
  if (count === null) {
    return { allowed: true, retryAfterSeconds: 0, remaining: limit }
  }

  if (count > limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, resetAt - now),
      remaining: 0,
    }
  }

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, limit - count),
  }
}
