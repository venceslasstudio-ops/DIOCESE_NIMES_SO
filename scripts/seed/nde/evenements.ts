/**
 * Seed événements NDE (RRULE inclus).
 */
import type { BasePayload } from 'payload'
import { loadYaml } from '../lib/yaml-loader'
import { upsertBySlug, resolveParoisseId } from '../lib/upsert'
import { markdownToLexical } from '../lib/lexical-from-markdown'

interface EvenementYaml {
  slug: string
  titre: string
  description?: string
  categorie: string
  paroisseSlug: string
  dateDebut: string
  dateFin?: string
  dureeMinutes?: number
  rrule?: string
  lieu?: string
  publie: boolean
}

export async function seedEvenements(payload: BasePayload, force = false) {
  const evenements = loadYaml<EvenementYaml[]>('docs/seed-data/nde/evenements.yaml')
  const paroisseId = await resolveParoisseId(payload, 'notre-dame-des-enfants')
  if (!paroisseId) throw new Error('Paroisse NDE non trouvée')

  const results = []
  for (const e of evenements) {
    const r = await upsertBySlug(
      payload,
      'evenements',
      e.slug,
      {
        titre: e.titre,
        description: e.description ? markdownToLexical(e.description) : undefined,
        dateDebut: e.dateDebut,
        dateFin: e.dateFin,
        rrule: e.rrule,
        paroisses: [paroisseId],
        lieu: e.lieu,
        categorie: e.categorie as never,
        statut: (e.publie ? 'published' : 'draft') as never,
      },
      force,
    )
    results.push(r)
  }

  payload.logger.info(
    `[seed] evenements : ${results.filter((r) => r.operation === 'created').length} créés`,
  )
  return results
}
