import 'server-only'

import type { PostgresAdapter } from '@payloadcms/db-postgres'
import type { BasePayload } from 'payload'

/**
 * Sérialise les opérations concurrentes sur la liste des volontaires d'une
 * mission via un verrou consultatif Postgres (`pg_advisory_xact_lock`).
 *
 * Pourquoi ce helper :
 * Les server actions `prendreMission` / `retirerMission` font un read →
 * modify → write sur le champ `volontaires` (relation hasMany, junction
 * `missions_rels`). Sans sérialisation, deux requêtes concurrentes
 * lisent la même liste, calculent leur nouvelle liste indépendamment, et
 * la dernière écriture écrase l'autre — un volontaire perdu ou un
 * dépassement de `nbVolontairesMax`.
 *
 * Le verrou consultatif Postgres est :
 * - per-mission (pas de contention globale)
 * - automatiquement libéré à la fin de la transaction (`xact_lock`)
 * - léger (pas de table de lock, pas de row lock)
 * - compatible avec les poolers Supabase (verrou détenu pour la durée
 *   de la transaction uniquement, dans la même connexion).
 *
 * Usage :
 *   await withMissionLock(payload, missionId, async () => {
 *     // toute la séquence read-modify-write s'exécute sous lock
 *   })
 *
 * Note : on utilise le pool pg directement plutôt que `payload.db.beginTransaction()`
 * + `transactionID` car les server actions effectuent plusieurs `payload.update()`
 * indépendants ; serialiser via advisory lock court-circuite la complexité de
 * propager le `transactionID` dans toute la chaîne d'appels (incluant
 * `countVolontaires`, `findByID`, etc.).
 */
export async function withMissionLock<T>(
  payload: BasePayload,
  missionId: number,
  fn: () => Promise<T>,
): Promise<T> {
  const adapter = payload.db as unknown as PostgresAdapter
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  const pool = adapter.pool
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!pool) {
    // Adapter sans pool (dev/CI sans Postgres) : fallback non-atomique mais
    // l'absence de concurrence en dev rend ce cas peu risqué.
    return fn()
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    // Espace de clé `mission:<id>` : on utilise les deux entiers de la
    // signature `pg_advisory_xact_lock(int4, int4)` pour scoper le verrou
    // dans un namespace dédié (premier int4 = magic number 'MISS').
    await client.query('SELECT pg_advisory_xact_lock($1, $2)', [4_949_549, missionId])
    const result = await fn()
    await client.query('COMMIT')
    return result
  } catch (err) {
    try {
      await client.query('ROLLBACK')
    } catch {
      // ignore rollback failure
    }
    throw err
  } finally {
    client.release()
  }
}
