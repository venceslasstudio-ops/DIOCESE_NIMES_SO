/**
 * KV store partagé — adaptateur REST Upstash Redis (Edge + Node safe).
 *
 * Remplace l'ancien binding Cloudflare KV `RATE_LIMIT_KV`, mort depuis la
 * migration sur Vercel (le runtime Vercel n'expose aucun binding KV). Lit les
 * identifiants soit au format Upstash natif
 * (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`), soit au format
 * Vercel KV / Marketplace (`KV_REST_API_URL` / `KV_REST_API_TOKEN`) — les deux
 * exposent strictement la même API REST.
 *
 * Sans identifiants configurés (dev local, ou store non encore provisionné),
 * tous les helpers renvoient `null` → l'appelant dégrade gracieusement
 * (fail-open). Aucune dépendance npm : on parle directement à l'API REST via
 * `fetch`, compatible Edge Runtime (middleware) comme Node (routes/actions).
 */
import { getEnv } from '@/lib/env'

interface KvCreds {
  url: string
  token: string
}

// `undefined` = pas encore résolu ; `null` = résolu mais non configuré.
let resolved: KvCreds | null | undefined

/** Résout les identifiants KV depuis l'environnement (mémoïsé). */
export function getKvCreds(): KvCreds | null {
  if (resolved !== undefined) return resolved
  const env = getEnv()
  const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL ?? null
  const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN ?? null
  resolved = url && token ? { url: url.replace(/\/$/, ''), token } : null
  return resolved
}

/** `true` si un store KV est réellement disponible à l'exécution. */
export function isKvConfigured(): boolean {
  return getKvCreds() !== null
}

type PipelineResult = { result?: unknown; error?: string }[]

/**
 * Exécute un pipeline de commandes Redis via l'API REST Upstash.
 * Renvoie `null` si le store n'est pas configuré OU en cas d'échec réseau —
 * fail-open : on ne laisse jamais une panne KV bloquer l'application.
 */
async function pipeline(commands: (string | number)[][]): Promise<PipelineResult | null> {
  const creds = getKvCreds()
  if (!creds) return null
  try {
    const res = await fetch(`${creds.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${creds.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(1500),
      cache: 'no-store',
    })
    if (!res.ok) return null
    const raw: unknown = await res.json()
    return raw as PipelineResult
  } catch {
    return null
  }
}

/**
 * Incrémente un compteur et (re)pose son TTL, en un aller-retour atomique.
 * Renvoie la valeur APRÈS incrément, ou `null` si le store est indisponible.
 */
export async function kvIncrWithTtl(key: string, ttlSeconds: number): Promise<number | null> {
  const out = await pipeline([
    ['INCR', key],
    ['EXPIRE', key, ttlSeconds],
  ])
  const incr = out?.[0]?.result
  return typeof incr === 'number' ? incr : null
}

/**
 * Pose une valeur uniquement si la clé n'existe pas (SET NX EX) — primitive de
 * verrou d'idempotence. Renvoie `true` si posée (première fois), `false` si la
 * clé existait déjà, `null` si le store est indisponible.
 */
export async function kvSetNx(
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<boolean | null> {
  const out = await pipeline([['SET', key, value, 'NX', 'EX', ttlSeconds]])
  if (!out) return null
  // Upstash renvoie "OK" si la valeur est posée, `null` si NX a échoué.
  return out[0]?.result === 'OK'
}

/** Lit une clé. Renvoie `null` si absente ou store indisponible. */
export async function kvGet(key: string): Promise<string | null> {
  const out = await pipeline([['GET', key]])
  const v = out?.[0]?.result
  return typeof v === 'string' ? v : null
}

/** Pose une valeur (écrase), avec TTL optionnel en secondes. */
export async function kvSet(key: string, value: string, ttlSeconds?: number): Promise<void> {
  const cmd: (string | number)[] =
    ttlSeconds !== undefined ? ['SET', key, value, 'EX', ttlSeconds] : ['SET', key, value]
  await pipeline([cmd])
}

/**
 * Interface KV minimale historique (`get`/`put`) — adaptateur de compatibilité
 * pour les modules migrés depuis l'ancien binding Cloudflare KV `RATE_LIMIT_KV`
 * (idempotence, quota email, dédup). Renvoie `null` si le store est
 * indisponible → l'appelant dégrade gracieusement.
 */
export interface MinimalKV {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

export function getMinimalKv(): MinimalKV | null {
  if (!isKvConfigured()) return null
  return {
    get: (key) => kvGet(key),
    put: async (key, value, options) => {
      await kvSet(key, value, options?.expirationTtl)
    },
  }
}
