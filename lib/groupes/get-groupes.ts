import type { Where } from 'payload'
import { getPayload } from '../payload/getPayloadHMR'
import type { Groupe } from '../../payload-types'
import type { CategorieGroupeValue } from './categories'

export interface GroupesFilterParams {
  paroisse?: string
  categorie?: CategorieGroupeValue
}

export interface GroupesFeedResult {
  docs: Groupe[]
  count: number
}

export async function getGroupesFeed(params: GroupesFilterParams): Promise<GroupesFeedResult> {
  const payload = await getPayload()

  const conditions: Where[] = [
    { statut: { equals: 'published' } },
    { actif: { equals: true } },
  ]

  if (params.paroisse && params.paroisse !== 'toutes') {
    conditions.push({ 'paroisse.slug': { equals: params.paroisse } })
  }

  if (params.categorie) {
    conditions.push({ categorieGroupe: { equals: params.categorie } })
  }

  const result = await payload.find({
    collection: 'groupes',
    where: { and: conditions },
    sort: ['ordrePriorite', 'nom'],
    limit: 500,
    depth: 1,
    overrideAccess: false,
  })

  return { docs: result.docs, count: result.totalDocs }
}
