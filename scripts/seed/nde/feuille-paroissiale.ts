/**
 * Seed feuille paroissiale PDF NDE.
 *
 * NOTE: la collection feuilles-paroissiales est un registre avec storageKey,
 * contentHash, byteSize, etc. Le PDF source doit exister sur disque.
 * Si absent → skip avec warning (non bloquant).
 */
import { createHash } from 'crypto'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'
import type { BasePayload } from 'payload'
import { upsert, resolveParoisseId } from '../lib/upsert'

export async function seedFeuilleParoissiale(payload: BasePayload, force = false) {
  const paroisseId = await resolveParoisseId(payload, 'notre-dame-des-enfants')
  if (!paroisseId) throw new Error('Paroisse NDE non trouvée')

  const pdfPath = 'docs/seed-data/nde/feuille-paroissiale-2026-04.pdf'
  if (!existsSync(resolve(pdfPath))) {
    payload.logger.warn(`[seed] feuille-paroissiale : PDF absent (${pdfPath}), skip`)
    return null
  }

  const buffer = readFileSync(resolve(pdfPath))
  const contentHash = createHash('sha256').update(buffer).digest('hex')
  const weekIsoLabel = '2026-W14'
  const storageKey = `feuilles/nde/${weekIsoLabel}.pdf`

  const r = await upsert(payload, {
    collection: 'feuilles-paroissiales',
    where: { paroisseId: { equals: paroisseId }, weekIsoLabel: { equals: weekIsoLabel } },
    data: {
      paroisseId,
      weekStart: '2026-03-30T00:00:00.000Z',
      weekIsoLabel,
      storageKey,
      contentHash,
      byteSize: buffer.length,
      generatedAt: new Date().toISOString(),
      generationDurationMs: 0,
      triggerSource: 'manual' as never,
      version: 1,
    },
    force,
  })

  payload.logger.info(`[seed] feuille-paroissiale → ${r.operation}`)
  return r
}
