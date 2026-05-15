import type { CollectionConfig, FieldAccess } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

import {
  missionCreate,
  missionDelete,
  missionRead,
  missionUpdate,
} from '../lib/payload/access-missions'
import { validateLexicalJson } from '../lib/payload/validate-lexical'
import { missionFeatures } from '../lib/payload/lexical-features'
import { autoSlugMission } from '../hooks/autoSlugMission'
import { notifyMissionPublished } from '../hooks/notifyMissionPublished'
import { validateParoisseContrib } from '../hooks/validateParoisseContrib'
import { isSuperAdmin, isPretre, isContributeur } from '../lib/payload/access'

const canReadVolontairesField: FieldAccess = ({ req: { user } }) => {
  if (!user) return false
  if (isSuperAdmin(user) || isPretre(user)) return true
  if (isContributeur(user)) {
    const slugs = (user.paroissesContrib ?? [])
      .map((p) =>
        typeof p === 'object' && 'slug' in p ? (p as { slug?: string }).slug : undefined,
      )
      .filter((s): s is string => typeof s === 'string')
    return slugs.length > 0
  }
  return false
}

export const Missions: CollectionConfig = {
  slug: 'missions',
  labels: { singular: 'Mission', plural: 'Missions' },
  versions: {
    drafts: true,
    maxPerDoc: 10,
  },
  admin: {
    useAsTitle: 'titre',
    defaultColumns: ['titre', 'paroisse', 'categoriemission', 'statut', 'urgence', 'updatedAt'],
    description: 'Missions de bénévolat paroissiales.',
  },
  access: {
    read: missionRead,
    create: missionCreate,
    update: missionUpdate,
    delete: missionDelete,
  },
  hooks: {
    beforeValidate: [autoSlugMission],
    beforeChange: [validateParoisseContrib],
    afterChange: [notifyMissionPublished],
  },
  fields: [
    {
      name: 'titre',
      type: 'text',
      label: 'Titre',
      required: true,
      maxLength: 100,
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Slug (URL)',
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Généré automatiquement depuis le titre.',
        position: 'sidebar',
      },
    },
    {
      name: 'description',
      type: 'richText',
      label: 'Description',
      editor: lexicalEditor({ features: missionFeatures }),
      validate: (value: unknown) => {
        try {
          validateLexicalJson(value)
        } catch (err) {
          return err instanceof Error ? err.message : 'Description Lexical invalide.'
        }
        return true
      },
    },
    {
      name: 'paroisse',
      type: 'relationship',
      label: 'Paroisse',
      relationTo: 'paroisses',
      required: true,
      hasMany: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'categoriemission',
      type: 'select',
      label: 'Catégorie',
      required: true,
      admin: { position: 'sidebar' },
      options: [
        { label: 'Eucharistie malades', value: 'eucharistie-malades' },
        { label: 'Nettoyage', value: 'nettoyage' },
        { label: 'Accueil', value: 'accueil' },
        { label: 'Animation liturgique', value: 'animation-liturgique' },
        { label: 'Jardinage', value: 'jardinage' },
        { label: 'Aide administrative', value: 'aide-administrative' },
        { label: 'Transport', value: 'transport' },
        { label: 'Animation enfants', value: 'animation-enfants' },
        { label: 'Kermesse', value: 'kermesse' },
        { label: 'Informatique', value: 'informatique' },
        { label: 'Autre', value: 'autre' },
      ],
    },
    {
      name: 'competences',
      type: 'array',
      label: 'Compétences requises',
      maxRows: 5,
      admin: { position: 'sidebar' },
      fields: [
        {
          name: 'competence',
          type: 'text',
          label: 'Compétence',
          required: true,
        },
      ],
    },
    {
      name: 'urgence',
      type: 'select',
      label: 'Urgence',
      required: true,
      defaultValue: 'normale',
      index: true,
      admin: { position: 'sidebar' },
      options: [
        { label: 'Normale', value: 'normale' },
        { label: 'Urgente', value: 'urgente' },
      ],
    },
    {
      name: 'dateDebut',
      type: 'date',
      label: 'Date de début',
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Si mission ponctuelle.',
      },
    },
    {
      name: 'dateFin',
      type: 'date',
      label: 'Date de fin',
      admin: {
        position: 'sidebar',
        description: 'Si mission avec deadline.',
      },
    },
    {
      name: 'nbVolontairesMin',
      type: 'number',
      label: 'Nombre de volontaires minimum',
      min: 1,
      admin: {
        position: 'sidebar',
        description: 'Nombre de volontaires nécessaires.',
      },
    },
    {
      name: 'nbVolontairesMax',
      type: 'number',
      label: 'Nombre de volontaires maximum',
      min: 1,
      admin: {
        position: 'sidebar',
        description: 'Plafond de volontaires (optionnel).',
      },
    },
    {
      name: 'statut',
      type: 'select',
      label: 'Statut',
      required: true,
      defaultValue: 'ouverte',
      index: true,
      admin: { position: 'sidebar' },
      options: [
        { label: 'Ouverte', value: 'ouverte' },
        { label: 'Pourvue', value: 'pourvue' },
        { label: 'Annulée', value: 'annulee' },
        { label: 'Terminée', value: 'terminee' },
      ],
    },
    {
      name: 'volontaires',
      type: 'relationship',
      label: 'Volontaires',
      relationTo: 'utilisateurs',
      hasMany: true,
      access: {
        read: canReadVolontairesField,
        update: canReadVolontairesField,
        create: canReadVolontairesField,
      },
      admin: {
        position: 'sidebar',
        description: 'Liste des volontaires inscrits (visible staff uniquement).',
      },
    },
    {
      name: 'objectifEuros',
      type: 'number',
      label: 'Objectif de collecte (€)',
      min: 0,
      admin: {
        position: 'sidebar',
        description: 'Montant cible de la collecte en euros. Laisser vide si pas de collecte.',
      },
    },
    {
      name: 'collecteEuros',
      type: 'number',
      label: 'Montant collecté (€)',
      min: 0,
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        description: 'Montant déjà collecté en euros.',
      },
    },
    {
      name: 'contactNom',
      type: 'text',
      label: 'Contact organisateur',
      admin: {
        position: 'sidebar',
        description: "Contact interne pour l'organisateur.",
      },
    },
    {
      name: 'notifPushEnvoyee',
      type: 'checkbox',
      label: 'Notification push envoyée',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Flag interne — empêche les doubles envois de notification push.',
      },
    },
  ],
}

export default Missions
