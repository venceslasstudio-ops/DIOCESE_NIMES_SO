/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unnecessary-condition */
/* eslint-disable @typescript-eslint/restrict-template-expressions */
import type { CollectionBeforeValidateHook } from 'payload'
import { validateRruleString } from '../lib/payload/validate-rrule'
import slugify from 'slugify'

export const autoSlugEvenement: CollectionBeforeValidateHook = async ({ data, operation, req }) => {
  // Slug auto-generation
  if (data?.dateDebut && data?.titre) {
    const datePrefix = new Date(data.dateDebut).toISOString().slice(0, 10)
    const baseSlug = `${datePrefix}-${slugify(data.titre, { locale: 'fr', lower: true, strict: true })}`

    if (operation === 'create') {
      const payload = req.payload
      let candidate = baseSlug
      let suffix = 1
      while (true) {
        const existing = await payload.find({
          collection: 'evenements',
          where: { slug: { equals: candidate } },
          limit: 1,
        })
        if (existing.totalDocs === 0) break
        suffix++
        candidate = `${baseSlug}-${suffix}`
      }
      data.slug = candidate
    }
  }

  // dateFin validation
  if (data?.dateFin && data?.dateDebut) {
    if (new Date(data.dateFin) < new Date(data.dateDebut)) {
      throw new Error('La date de fin doit être postérieure à la date de début.')
    }
  }

  // RRULE validation
  if (data?.rrule) {
    if (!validateRruleString(data.rrule)) {
      throw new Error('La règle de récurrence RRULE est invalide. Vérifiez le format RFC 5545.')
    }
  }

  // categorieSpeciale / paroisses validation
  if (data?.categorieSpeciale === 'premier-vendredi-nde') {
    const paroisseIds = Array.isArray(data.paroisses) ? data.paroisses : []
    const payload = req.payload
    const nde = await payload.find({
      collection: 'paroisses',
      where: { slug: { equals: 'notre-dame-des-enfants' } },
      limit: 1,
    })
    const ndeId = nde.docs[0]?.id
    if (!ndeId || !paroisseIds.includes(ndeId)) {
      throw new Error(
        'La catégorie spéciale "1er vendredi NDE" requiert la paroisse Notre-Dame des Enfants.',
      )
    }
  }

  return data
}
