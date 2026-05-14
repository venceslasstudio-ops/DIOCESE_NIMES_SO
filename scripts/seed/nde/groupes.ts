/**
 * Seed groupes & mouvements NDE.
 */
import type { BasePayload } from 'payload'
import { loadYaml } from '../lib/yaml-loader'
import { upsertBySlug, resolveParoisseId } from '../lib/upsert'
import { markdownToLexical } from '../lib/lexical-from-markdown'

interface GroupeYaml {
  slug: string
  nom: string
  description?: string
  categorieGroupe: string
  responsable?: {
    nom: string
    email?: string | null
  }
  telephone?: string | null
  horaires?: string
  paroisseSlug: string
  image?: string | null
  actif?: boolean
  statut?: string
}

export async function seedGroupes(payload: BasePayload, force = false) {
  const groupes = loadYaml<GroupeYaml[]>('docs/seed-data/nde/groupes.yaml')
  const paroisseId = await resolveParoisseId(payload, 'notre-dame-des-enfants')
  if (!paroisseId) throw new Error('Paroisse NDE non trouvée')

  const results = []
  for (const g of groupes) {
    const r = await upsertBySlug(
      payload,
      'groupes',
      g.slug,
      {
        nom: g.nom,
        description: g.description ? markdownToLexical(g.description) : undefined,
        paroisse: paroisseId,
        categorieGroupe: g.categorieGroupe as never,
        responsable: g.responsable
          ? { nom: g.responsable.nom, email: g.responsable.email }
          : undefined,
        actif: g.actif ?? true,
        statut: (g.statut ?? 'published') as never,
      },
      force,
    )
    results.push(r)
  }

  payload.logger.info(
    `[seed] groupes : ${results.filter((r) => r.operation === 'created').length} créés`,
  )
  return results
}
