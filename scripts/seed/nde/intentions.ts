/**
 * Seed intentions de prière NDE (anonymes obligatoires).
 */
import type { BasePayload } from 'payload'
import { loadYaml } from '../lib/yaml-loader'
import { upsert, resolveParoisseId } from '../lib/upsert'

interface IntentionYaml {
  texte: string
  categorie: string
  anonyme: boolean
  paroisseSlug: string
  statut: string
}

export async function seedIntentions(payload: BasePayload, force = false) {
  const intentions = loadYaml<IntentionYaml[]>('docs/seed-data/nde/intentions.yaml')
  const paroisseId = await resolveParoisseId(payload, 'notre-dame-des-enfants')
  if (!paroisseId) throw new Error('Paroisse NDE non trouvée')

  const results = []
  for (const intent of intentions) {
    // Pas de slug sur intentions-priere → upsert par texte + catégorie
    const r = await upsert(payload, {
      collection: 'intentions-priere',
      where: {
        and: [{ texte: { equals: intent.texte } }, { statut: { equals: intent.statut } }],
      },
      data: {
        texte: intent.texte,
        anonyme: intent.anonyme,
        statut: intent.statut as never,
        paroisse: paroisseId,
      },
      force,
    })
    results.push(r)
  }

  payload.logger.info(
    `[seed] intentions : ${results.filter((r) => r.operation === 'created').length} créés`,
  )
  return results
}
