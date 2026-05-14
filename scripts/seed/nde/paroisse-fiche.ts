/**
 * Seed fiche paroisse NDE — mise à jour de la fiche existante (story 1.6).
 */
import type { BasePayload } from 'payload'
import { loadYaml } from '../lib/yaml-loader'
import { upsertBySlug } from '../lib/upsert'
import { markdownToLexical } from '../lib/lexical-from-markdown'

interface ParoisseYaml {
  slug: string
  nom: string
  adresse?: string
  telephone?: string
  email?: string
  horairesAccueil?: { jour: string; creneaux: string[] }[]
  horairesMessesEte?: Record<string, unknown>
  horairesMessesHiver?: Record<string, unknown>
  horairesConfessions?: { jour: string; creneau: string }[]
  adorationEucharistique?: { jour: string; creneau: string }[]
  photoExterieure?: string
  photoInterieure?: string
  photoCure?: string
  description?: string
  statutEnrichissement?: string
}

export async function seedParoisseFiche(payload: BasePayload, force = false) {
  const data = loadYaml<ParoisseYaml>('docs/seed-data/nde/paroisse.yaml')

  const descriptionLexical = data.description ? markdownToLexical(data.description) : undefined

  const result = await upsertBySlug(
    payload,
    'paroisses',
    data.slug,
    {
      nom: data.nom,
      adresse: data.adresse,
      telephone: data.telephone,
      email: data.email,
      horairesEte: data.horairesMessesEte,
      horairesHiver: data.horairesMessesHiver,
      adoration: data.adorationEucharistique?.map((a) => `${a.jour} ${a.creneau}`).join(', '),
      confession: data.horairesConfessions?.map((c) => `${c.jour} ${c.creneau}`).join(', '),
      description: descriptionLexical,
      statutEnrichissement: (data.statutEnrichissement ?? 'complet') as never,
    },
    force,
  )

  payload.logger.info(`[seed] paroisse-fiche : ${data.slug} → ${result.operation}`)
  return result
}
