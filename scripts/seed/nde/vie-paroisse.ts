/**
 * Seed vie paroissiale NDE — RGPD strict : skip si pas consentement.
 */
import type { BasePayload } from 'payload'
import { loadYaml } from '../lib/yaml-loader'
import { upsertBySlug, resolveParoisseId } from '../lib/upsert'
import { markdownToLexical } from '../lib/lexical-from-markdown'

interface VieParoisseYaml {
  type: 'deces' | 'mariage' | 'bapteme'
  nomPrincipal: string
  nomSecondaire?: string
  dateEvenement: string
  paroisseSlug: string
  consentementPublication: boolean
  consentementPhoto: boolean
  statut: string
  description?: string
}

export async function seedVieParoisse(payload: BasePayload, force = false) {
  const entries = loadYaml<VieParoisseYaml[]>('docs/seed-data/nde/vie-paroisse.yaml')
  const paroisseId = await resolveParoisseId(payload, 'notre-dame-des-enfants')
  if (!paroisseId) throw new Error('Paroisse NDE non trouvée')

  const results = []
  for (const entry of entries) {
    if (!entry.consentementPublication) {
      payload.logger.warn(
        `[seed] vie-paroisse SKIP : "${entry.nomPrincipal}" sans consentementPublication`,
      )
      continue
    }

    const slugBase = `${entry.type}-${entry.nomPrincipal
      .toLowerCase()
      .replace(/\s+/g, '-')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')}-${entry.dateEvenement.slice(0, 4)}`
    const slug = slugBase.slice(0, 100)

    const r = await upsertBySlug(
      payload,
      'vie-paroisse',
      slug,
      {
        type: entry.type,
        nomPrincipal: entry.nomPrincipal,
        nomSecondaire: entry.nomSecondaire,
        dateEvenement: entry.dateEvenement,
        paroisse: paroisseId,
        consentementPublication: entry.consentementPublication,
        consentementPhoto: entry.consentementPhoto,
        statut: entry.statut as never,
        description: entry.description ? markdownToLexical(entry.description) : undefined,
      },
      force,
    )
    results.push(r)
  }

  payload.logger.info(
    `[seed] vie-paroisse : ${results.filter((r) => r.operation === 'created').length} créés`,
  )
  return results
}
