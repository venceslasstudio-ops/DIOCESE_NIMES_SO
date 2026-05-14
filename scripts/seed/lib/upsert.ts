/**
 * Helpers idempotents pour le seed Payload.
 *
 * Pattern : findByUniqueField → create si absent, update si `--force`.
 */
import type { BasePayload, Where } from 'payload'

export interface UpsertOptions {
  collection: string
  where: Where

  data: Record<string, any>
  force?: boolean
}

export interface UpsertResult {
  id: number | string
  operation: 'created' | 'updated' | 'skipped'
}

/**
 * Upsert générique : recherche par contrainte `where`, crée si absent,
 * met à jour si `force=true` et document existant.
 */
export async function upsert(payload: BasePayload, opts: UpsertOptions): Promise<UpsertResult> {
  const existing = await payload.find({
    collection: opts.collection as never,
    where: opts.where,
    limit: 1,
    overrideAccess: true,
  })

  const doc = existing.docs[0] as unknown as { id: number | string } | undefined
  if (doc) {
    if (opts.force) {
      const updated = await payload.update({
        collection: opts.collection as never,
        id: doc.id,
        data: opts.data as never,
        overrideAccess: true,
      })
      return { id: (updated as unknown as { id: number | string }).id, operation: 'updated' }
    }
    return { id: doc.id, operation: 'skipped' }
  }

  const created = await payload.create({
    collection: opts.collection as never,
    data: opts.data as never,
    overrideAccess: true,
  })
  return { id: (created as unknown as { id: number | string }).id, operation: 'created' }
}

/**
 * Raccourci : upsert par slug (le champ unique le plus courant).
 */
export async function upsertBySlug(
  payload: BasePayload,
  collection: string,
  slug: string,

  data: Record<string, any>,
  force = false,
): Promise<UpsertResult> {
  return upsert(payload, {
    collection,
    where: { slug: { equals: slug } },
    data,
    force,
  })
}

/**
 * Résolution d'un ID de paroisse à partir de son slug.
 * Utilisé par tous les scripts de seed pour lier les entités.
 */
export async function resolveParoisseId(
  payload: BasePayload,
  slug: string,
): Promise<number | null> {
  const res = await payload.find({
    collection: 'paroisses',
    where: { slug: { equals: slug } },
    limit: 1,
    overrideAccess: true,
  })
  const doc = res.docs[0]
  return doc ? doc.id : null
}
