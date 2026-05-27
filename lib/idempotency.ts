/**
 * Idempotency helper via Cloudflare KV binding (RATE_LIMIT_KV).
 *
 * Pattern : le client génère un Idempotency-Key (UUID) et le réutilise pour
 * tout retry du même formulaire. Côté serveur, on consulte le KV avant
 * d'exécuter l'opération ; si la clé existe, on renvoie le résultat caché.
 *
 * En développement (pas de binding CF), `withIdempotency` se dégrade en
 * exécution toujours-fraîche (no-op). `readIdempotencyKey()` reste
 * fonctionnel.
 *
 * Pré-requis prod : binding `RATE_LIMIT_KV` déjà configuré pour le rate-limit.
 */

import 'server-only'
import { headers } from 'next/headers'
import { getCloudflareContext } from '@opennextjs/cloudflare'

const TTL_SECONDS = 60 * 10 // 10 minutes

interface MinimalKV {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

function getKV(): MinimalKV | null {
  if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') return null
  try {
    return (getCloudflareContext().env as { RATE_LIMIT_KV?: MinimalKV }).RATE_LIMIT_KV ?? null
  } catch {
    return null
  }
}

/**
 * Lit le header Idempotency-Key (ou son alias x-idempotency-key).
 * Renvoie null si absent — l'appelant décide de la politique.
 */
export async function readIdempotencyKey(): Promise<string | null> {
  const h = await headers()
  return h.get('Idempotency-Key') ?? h.get('x-idempotency-key')
}

/**
 * Exécute `fn` sous la garde d'une clé d'idempotence.
 * Si la clé existe déjà dans KV, renvoie le résultat caché sans réexécuter.
 * Sinon exécute, cache le résultat, et le renvoie.
 *
 * @param key  Identifiant unique (ex: `intention:${uuid}`, `notif-read:${id}`).
 * @param fn   Opération à dédupliquer.
 */
export async function withIdempotency<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const kv = getKV()
  if (!kv) return fn()

  try {
    const cached = await kv.get(`idem:${key}`)
    if (cached) {
      return JSON.parse(cached) as T
    }
  } catch {
    // KV en panne : on dégrade en exécution normale plutôt que de bloquer.
    return fn()
  }

  const result = await fn()
  try {
    await kv.put(`idem:${key}`, JSON.stringify(result), { expirationTtl: TTL_SECONDS })
  } catch {
    // Échec d'écriture cache : on a quand même un résultat à renvoyer.
  }
  return result
}
