import type { CollectionConfig } from 'payload'
import { ValidationError } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

import { feuilleHookParoisses } from '../hooks/feuille/paroisses-after-change'
import { isContributeur, isSuperAdmin, paroissesContribSlugs } from '../lib/payload/access'
import { HorairesSchema } from '../lib/validation/horaires'

/**
 * Paroisses — les 5 fiches paroissiales du pôle Nîmes Sud-Ouest.
 *
 * Intégrité référentielle stricte : `delete: () => false` (cf. AC-2 story 1.6).
 * Référencée par toutes les collections multi-paroisse (Annonces, Événements,
 * Homélies, Vie de la paroisse, Groupes, Missions...).
 *
 * Les access control multi-paroisse pour `contributeur` (filtrage par slug ∈
 * user.paroisses_contrib) sont câblés en story 1.7 (collection Utilisateurs
 * étendue). Pour l'instant : super-admin + pretre OK ; autres : refus.
 */
export const Paroisses: CollectionConfig = {
  slug: 'paroisses',
  labels: { singular: 'Paroisse', plural: 'Paroisses' },
  typescript: {
    interface: 'Paroisse',
  },
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['ordreAffichage', 'nom', 'slug', 'horairesActifs'],
    description:
      'Les 5 paroisses du pôle Nîmes Sud-Ouest. Suppression désactivée (intégrité référentielle).',
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => isSuperAdmin(user),
    update: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || user.role === 'pretre') return true
      if (isContributeur(user)) {
        const slugs = paroissesContribSlugs(user)
        if (slugs.length === 0) return false
        return { slug: { in: slugs } }
      }
      return false
    },
    delete: () => false,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.horairesEte !== undefined && data.horairesEte !== null) {
          const r = HorairesSchema.safeParse(data.horairesEte)
          if (!r.success)
            throw new ValidationError({
              errors: [{ path: 'horairesEte', message: r.error.message }],
            })
        }
        if (data?.horairesHiver !== undefined && data.horairesHiver !== null) {
          const r = HorairesSchema.safeParse(data.horairesHiver)
          if (!r.success)
            throw new ValidationError({
              errors: [{ path: 'horairesHiver', message: r.error.message }],
            })
        }
        return data
      },
    ],
    beforeChange: [
      ({
        data,
        originalDoc,
        req,
        operation,
      }: {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data: any
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        originalDoc?: any
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        req: any
        operation: string
      }) => {
        if (operation !== 'update' || !originalDoc) return data as unknown
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        const dataSlug: string | null = typeof data.slug === 'string' ? (data.slug as string) : null
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        const origSlugRaw: unknown = originalDoc?.slug
        const origSlug: string = typeof origSlugRaw === 'string' ? origSlugRaw : ''
        if (dataSlug && dataSlug !== origSlug) {
          // Bloquer les changements de slug si la paroisse est référencée.
          // Au seed initial seules les Paroisses existent ; on durcira la
          // vérification quand les collections aval seront créées (epic 2+).
          // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call
          req.payload.logger.warn(
            `[Paroisses] Tentative de changement de slug ${origSlug} → ${dataSlug}. Bloquée pour intégrité référentielle.`,
          )
          throw new Error(
            "Le slug d'une paroisse ne peut être modifié (intégrité référentielle). Contacter un super-admin.",
          )
        }
        return data as unknown
      },
    ],
    afterChange: [
      feuilleHookParoisses,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ({ doc }: { doc: any }) => {
        // Hors contexte Next (CLI seed, scripts), revalidate* throw —
        // on swallow car la revalidation est implicite au prochain render.
        try {
          revalidateTag('paroisses')
          // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
          if (typeof doc?.slug === 'string') revalidatePath(`/paroisses/${doc.slug as string}`)
        } catch {
          /* no-op hors request Next */
        }
      },
    ],
  },
  fields: [
    { name: 'nom', type: 'text', required: true },
    {
      name: 'nomCourt',
      type: 'text',
      admin: {
        description:
          'Nom court pour les pilules du sélecteur (ex: "Bethléem"). Optionnel — fallback sur nom.',
      },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        description: 'Identifiant kebab-case (ex: bethleem). Non modifiable après création.',
      },
    },
    { name: 'adresse', type: 'text' },
    { name: 'telephone', type: 'text' },
    { name: 'email', type: 'email' },
    {
      name: 'photoCouvUrl',
      type: 'text',
      label: 'Photo couverture (URL ou path)',
      admin: {
        description: 'Sera converti en relation → medias en story 1.8/1.9 (cf. deferred-work).',
      },
    },
    {
      name: 'couleur',
      type: 'text',
      admin: { description: 'Couleur identitaire (hex #RRGGBB).' },
    },
    {
      name: 'horairesEte',
      type: 'json',
      admin: {
        description: 'Forme : { samedi?: "HH:MM", dimanche?: "HH:MM", semaine: [{jour, heure}] }',
      },
    },
    { name: 'horairesHiver', type: 'json' },
    {
      name: 'horairesActifs',
      type: 'select',
      defaultValue: 'hiver',
      options: [
        { label: 'Été', value: 'ete' },
        { label: 'Hiver', value: 'hiver' },
      ],
    },
    { name: 'adoration', type: 'text' },
    { name: 'confession', type: 'text' },
    { name: 'chapelet', type: 'text' },
    {
      name: 'coordonneesGps',
      type: 'group',
      fields: [
        { name: 'lat', type: 'number' },
        { name: 'lng', type: 'number' },
      ],
    },
    { name: 'description', type: 'richText' },
    {
      name: 'couleurLiturgiqueIfPrincipale',
      type: 'checkbox',
      defaultValue: false,
      label: 'Paroisse principale géographiquement',
    },
    {
      name: 'ordreAffichage',
      type: 'number',
      defaultValue: 0,
      admin: { description: 'Ordre dans le sélecteur de paroisse.' },
    },
    {
      name: 'statutEnrichissement',
      type: 'select',
      defaultValue: 'en-cours',
      options: [
        { label: 'En cours', value: 'en-cours' },
        { label: 'Complet', value: 'complet' },
      ],
      admin: {
        position: 'sidebar',
        description: 'Bandeau "enrichissement en cours" sur le frontend si ≠ complet.',
      },
    },
  ],
}

export default Paroisses
