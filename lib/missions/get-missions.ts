import 'server-only'

import { getPayload } from '@/lib/payload/getPayloadHMR'
import type { Where } from 'payload'
import type { Mission, Paroisse } from '@/payload-types'

export interface MissionsFilter {
  paroisseSlug?: string | null
  statut?: 'toutes' | 'ouverte' | 'urgente' | null
  categorie?: string | null
}

/** Champs publics de Mission — volontaires et flags internes exclus (RGPD). */
const PUBLIC_SELECT = {
  id: true,
  titre: true,
  slug: true,
  description: true,
  paroisse: true,
  categoriemission: true,
  competences: true,
  urgence: true,
  dateDebut: true,
  dateFin: true,
  nbVolontairesMin: true,
  nbVolontairesMax: true,
  statut: true,
  contactNom: true,
  createdAt: true,
  updatedAt: true,
} as const

function sortMissions(docs: Mission[]): Mission[] {
  return [...docs].sort((a, b) => {
    // Urgence d'abord (urgente avant normale)
    if (a.urgence === 'urgente' && b.urgence !== 'urgente') return -1
    if (a.urgence !== 'urgente' && b.urgence === 'urgente') return 1

    // dateDebut ASC, NULLS LAST
    if (a.dateDebut && b.dateDebut) {
      return new Date(a.dateDebut).getTime() - new Date(b.dateDebut).getTime()
    }
    if (a.dateDebut) return -1
    if (b.dateDebut) return 1

    // createdAt DESC
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

export async function getMissions(filter: MissionsFilter = {}): Promise<Mission[]> {
  const payload = await getPayload()

  const conditions: Where['and'] = []

  if (filter.paroisseSlug) {
    conditions.push({
      'paroisse.slug': { equals: filter.paroisseSlug },
    })
  }

  if (filter.statut === 'urgente') {
    conditions.push({
      and: [{ statut: { in: ['ouverte', 'pourvue'] } }, { urgence: { equals: 'urgente' } }],
    })
  } else {
    conditions.push({ statut: { in: ['ouverte', 'pourvue'] } })
  }

  if (filter.categorie) {
    conditions.push({ categoriemission: { equals: filter.categorie } })
  }

  const where: Where = conditions.length > 0 ? { and: conditions } : {}

  const { docs } = await payload.find({
    collection: 'missions',
    where,
    select: PUBLIC_SELECT,
    depth: 1,
    limit: 100,
  })

  return sortMissions(docs)
}

export async function getMissionBySlug(slug: string): Promise<Mission | null> {
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'missions',
    where: { slug: { equals: slug } },
    select: PUBLIC_SELECT,
    depth: 1,
    limit: 1,
  })
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  return (docs[0] as Mission | undefined) ?? null
}

export function resolveParoisse(p: Mission['paroisse']): Paroisse | null {
  if (!p || typeof p === 'number') return null
  return p
}
