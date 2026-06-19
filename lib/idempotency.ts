/**
 * Idempotency helper adossé au KV store partagé (Upstash Redis REST).
 *
 * Pattern : le client génère un Idempotency-Key (UUID) et le réutilise pour
 * tout retry du même formulaire. Côté serveur, on consulte le KV avant
 * d'exécuter l'opération ; si la clé existe, on renvoie le résultat caché.
 *
 * Sans store configuré (dev local, ou store non provisionné), `withIdempotency`
 * se dégrade en exécution toujours-fraîche (no-op). `readIdempotencyKey()`
 * reste fonctionnel.
 */

import 'server-only'
import { headers } from 'next/headers'
import { getMinimalKv } from '@/lib/kv/store'

const TTL_SECONDS = 60 * 10 // 10 minutes

function getKV() {
  return getMinimalKv()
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
