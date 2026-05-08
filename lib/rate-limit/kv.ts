/**
 * Rate limiting via Cloudflare KV binding (RATE_LIMIT_KV).
 *
 * Uses a fixed-window counter stored in CF KV. Not atomic — best-effort
 * protection against spam and abuse, acceptable for this use case.
 *
 * In development (no CF context) or if the KV binding is missing, all
 * requests are allowed (graceful degradation).
 *
 * Manual setup required (Samy):
 *   1. Create KV namespace "RATE_LIMIT_KV" in CF Dashboard
 *   2. Set the ID in wrangler.toml [[kv_namespaces]]
 *   3. Bind it in CF Pages Dashboard (preview + production)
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

interface CFEnv {
  RATE_LIMIT_KV?: MinimalKV
}

function getKV(): MinimalKV | null {
  try {
    if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') return null
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getRequestContext } = require(
      /* webpackIgnore: true */ '@cloudflare/next-on-pages',
    ) as {
      getRequestContext: () => { env: CFEnv }
    }
    const ctx = getRequestContext()
    return ctx.env.RATE_LIMIT_KV ?? null
  } catch {
    // Not in CF context (dev/test) — gracefully disable rate limiting
    return null
  }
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
