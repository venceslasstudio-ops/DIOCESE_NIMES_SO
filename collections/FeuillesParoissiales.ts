import type { CollectionConfig } from 'payload'

import {
  isSuperAdmin,
  isPretre,
  isContributeur,
  paroissesContribSlugs,
} from '../lib/payload/access'

/**
 * Registre des feuilles paroissiales générées (PDF stockés dans Supabase Storage).
 * Cette collection est purement passive : écrite uniquement par le système
 * (hooks afterChange, cron, trigger manuel). Aucune UI de création manuelle.
 */
export const FeuillesParoissiales: CollectionConfig = {
  slug: 'feuilles-paroissiales',
  labels: { singular: 'Feuille paroissiale', plural: 'Feuilles paroissiales' },
  admin: {
    useAsTitle: 'weekIsoLabel',
    defaultColumns: ['paroisseId', 'weekIsoLabel', 'version', 'generatedAt', 'triggerSource'],
    description:
      'Registre des feuilles PDF publiées. Régénéré automatiquement via hooks et cron. Pas de création manuelle.',
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || isPretre(user)) return true
      if (isContributeur(user)) {
        const slugs = paroissesContribSlugs(user)
        if (slugs.length === 0) return false
        return {
          'paroisseId.slug': { in: slugs },
        }
      }
      return false
    },
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      name: 'paroisseId',
      type: 'relationship',
      relationTo: 'paroisses',
      required: true,
      index: true,
    },
    {
      name: 'weekStart',
      type: 'date',
      required: true,
      index: true,
      admin: {
        description: 'Lundi 00:00 Europe/Paris (format ISO date sans heure)',
      },
    },
    {
      name: 'weekIsoLabel',
      type: 'text',
      required: true,
      admin: {
        description: 'Ex: 2026-W20. Unique combiné avec paroisseId.',
      },
    },
    {
      name: 'storageKey',
      type: 'text',
      required: true,
      admin: {
        description: 'Clé Supabase Storage (ex: feuilles/bethleem/2026-W20.pdf)',
      },
    },
    {
      name: 'contentHash',
      type: 'text',
      required: true,
      admin: {
        description: 'SHA-256 du PDF',
      },
    },
    {
      name: 'byteSize',
      type: 'number',
      required: true,
    },
    {
      name: 'generatedAt',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'generationDurationMs',
      type: 'number',
      required: true,
    },
    {
      name: 'sections',
      type: 'json',
      admin: {
        description: 'Métadonnées des sections présentes dans la feuille',
      },
    },
    {
      name: 'triggerSource',
      type: 'select',
      required: true,
      options: [
        { label: 'Manuel', value: 'manual' },
        { label: 'Annonce', value: 'annonce' },
        { label: 'Événement', value: 'evenement' },
        { label: 'Horaire', value: 'horaire' },
        { label: 'Intention', value: 'intention' },
        { label: 'Vie paroisse', value: 'vie-paroisse' },
        { label: 'Cron fallback', value: 'cron-fallback' },
      ],
    },
    {
      name: 'triggerDocId',
      type: 'text',
      admin: {
        description: 'ID du document ayant déclenché la régénération (optionnel)',
      },
    },
    {
      name: 'version',
      type: 'number',
      required: true,
      defaultValue: 1,
      admin: {
        description: 'Incrémenté à chaque régénération de la même semaine',
      },
    },
  ],
}

export default FeuillesParoissiales
