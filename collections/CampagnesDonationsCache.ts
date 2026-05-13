import type { CollectionConfig } from 'payload'

/**
 * Cache local des campagnes de donations récupérées depuis la source diocésaine.
 * Lecture publique (page /dons), écriture système uniquement (sync cron/manual).
 */
export const CampagnesDonationsCache: CollectionConfig = {
  slug: 'campagnes-donations-cache',
  labels: { singular: 'Campagne donations', plural: 'Campagnes donations (cache)' },
  admin: {
    useAsTitle: 'titre',
    defaultColumns: ['titre', 'statut', 'categorie', 'priorite', 'lastFetchedAt', 'sourceMode'],
    description:
      'Cache des campagnes de donations synchronisées depuis la source diocésaine. Lecture publique, écriture système uniquement.',
  },
  access: {
    read: () => true,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  indexes: [{ fields: ['statut', 'priorite'] }],
  fields: [
    {
      name: 'externalId',
      type: 'text',
      label: 'ID externe',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Clé naturelle de la source externe.' },
    },
    {
      name: 'titre',
      type: 'text',
      label: 'Titre',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Slug (URL)',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Slug unique pour référence interne.' },
    },
    {
      name: 'resume',
      type: 'textarea',
      label: 'Résumé',
      required: true,
      maxLength: 280,
    },
    {
      name: 'imageUrl',
      type: 'text',
      label: 'URL image',
      admin: { description: "URL HTTPS vers l'image de la campagne (optionnel)." },
    },
    {
      name: 'urlOfficielle',
      type: 'text',
      label: 'URL officielle',
      required: true,
      admin: { description: 'Lien externe vers la page officielle de la campagne.' },
    },
    {
      name: 'montantCible',
      type: 'number',
      label: 'Montant cible (€)',
      admin: { description: 'Objectif de collecte en euros.' },
    },
    {
      name: 'montantCollecte',
      type: 'number',
      label: 'Montant collecté (€)',
      admin: { description: 'Montant déjà collecté en euros.' },
    },
    {
      name: 'dateDebut',
      type: 'date',
      label: 'Date de début',
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'dateFin',
      type: 'date',
      label: 'Date de fin',
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'categorie',
      type: 'select',
      label: 'Catégorie',
      required: true,
      options: [
        { label: 'Denier', value: 'denier' },
        { label: 'Urgence', value: 'urgence' },
        { label: 'Mission', value: 'mission' },
        { label: 'Projet', value: 'projet' },
        { label: 'Autre', value: 'autre' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'priorite',
      type: 'number',
      label: 'Priorité',
      required: true,
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        description: 'Ordre de tri (0 = normal, plus haut = prioritaire).',
      },
    },
    {
      name: 'statut',
      type: 'select',
      label: 'Statut',
      required: true,
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Terminée', value: 'terminee' },
        { label: 'Archivée', value: 'archivee' },
      ],
      defaultValue: 'active',
      admin: { position: 'sidebar' },
    },
    {
      name: 'lastFetchedAt',
      type: 'date',
      label: 'Dernière synchronisation',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' }, position: 'sidebar' },
    },
    {
      name: 'sourceMode',
      type: 'select',
      label: 'Mode source',
      required: true,
      options: [
        { label: 'API', value: 'api' },
        { label: 'Scraping', value: 'scraping' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'rawSnapshot',
      type: 'json',
      label: 'Snapshot brut',
      admin: { description: 'Données brutes de la source (debug). Purgé après 30 jours.' },
    },
  ],
}

export default CampagnesDonationsCache
