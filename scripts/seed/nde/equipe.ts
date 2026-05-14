/**
 * Seed équipe pastorale NDE.
 */
import { randomUUID } from 'crypto'
import type { BasePayload } from 'payload'
import { loadYaml } from '../lib/yaml-loader'
import { upsert, resolveParoisseId } from '../lib/upsert'

interface EquipeMember {
  nom: string
  role: string
  bio?: string
  photo?: string
  email?: string | null
  estPretre: boolean
  estBenevole: boolean
  ordreAffichage: number
}

function mapCategoriePastorale(role: string): string {
  const lower = role.toLowerCase()
  if (lower.includes('curé') || lower.includes('pretre') || lower.includes('prêtre'))
    return 'pretre'
  if (lower.includes('diacre')) return 'diacre'
  if (lower.includes('religieu')) return 'religieux'
  return 'eap'
}

export async function seedEquipe(payload: BasePayload, force = false) {
  const members = loadYaml<EquipeMember[]>('docs/seed-data/nde/equipe.yaml')
  const paroisseId = await resolveParoisseId(payload, 'notre-dame-des-enfants')
  if (!paroisseId) throw new Error('Paroisse NDE non trouvée')

  const results = []
  for (const m of members) {
    const email =
      m.email ??
      `seed-equipe-${m.nom
        .toLowerCase()
        .replace(/\s+/g, '-')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')}@placeholder.local`
    const supabaseUid = randomUUID()

    const r = await upsert(payload, {
      collection: 'utilisateurs',
      where: { email: { equals: email } },
      data: {
        supabase_uid: supabaseUid,
        email,
        nom: m.nom,
        role: m.estPretre ? 'pretre' : 'contributeur',
        jobTitle: m.role,
        categoriePastorale: mapCategoriePastorale(m.role) as never,
        publicProfile: true,
        paroisse: paroisseId,
        paroissesAffichagePublic: [paroisseId],
        ordreAffichage: m.ordreAffichage,
        bioPublique: m.bio,
        photoUrl: m.photo,
      },
      force,
    })
    results.push(r)
  }

  payload.logger.info(
    `[seed] equipe : ${results.filter((r) => r.operation === 'created').length} créés, ${results.filter((r) => r.operation === 'updated').length} mis à jour`,
  )
  return results
}
