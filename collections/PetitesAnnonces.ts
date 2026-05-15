import type { CollectionConfig, FieldAccess } from 'payload'

import {
  petiteAnnonceCreate,
  petiteAnnonceDelete,
  petiteAnnonceRead,
  petiteAnnonceUpdate,
} from '../lib/payload/access-petites-annonces'
import { isSuperAdmin, isModerateur, isPretre } from '../lib/payload/access'
import { sanitizeTitrePetiteAnnonce } from '../hooks/sanitizeTitrePetiteAnnonce'
import { autoSlugPetiteAnnonce } from '../hooks/autoSlugPetiteAnnonce'
import { validatePetiteAnnonce } from '../hooks/validatePetiteAnnonce'

const canReadModerationField: FieldAccess = ({ req: { user } }) => {
  const u = user as Parameters<typeof isSuperAdmin>[0]
  return isSuperAdmin(u) || isModerateur(u) || isPretre(u)
}

export const PetitesAnnonces: CollectionConfig = {
  slug: 'petites-annonces',
  labels: { singular: 'Petite Annonce', plural: 'Petites Annonces' },
  admin: {
    useAsTitle: 'titre',
    defaultColumns: ['titre', 'paroisse', 'categorie', 'statut', 'dateExpiration', 'updatedAt'],
    description: 'Petites annonces entre paroissiens — workflow de modération renforcée.',
  },
  access: {
    read: petiteAnnonceRead,
    create: petiteAnnonceCreate,
    update: petiteAnnonceUpdate,
    delete: petiteAnnonceDelete,
  },
  hooks: {
    beforeValidate: [sanitizeTitrePetiteAnnonce, autoSlugPetiteAnnonce],
    beforeChange: [validatePetiteAnnonce],
  },
  fields: [
    {
      name: 'titre',
      type: 'text',
      label: 'Titre',
      required: true,
      maxLength: 80,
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
      type: 'textarea',
      label: 'Description',
      required: true,
      maxLength: 500,
      admin: {
        description: 'Texte simple uniquement — pas de mise en forme. 500 caractères max.',
      },
    },
    {
      name: 'categorie',
      type: 'select',
      label: 'Catégorie',
      required: true,
      options: [
        { label: 'Don', value: 'don' },
        { label: 'Vente', value: 'vente' },
        { label: 'Recherche', value: 'recherche' },
        { label: 'Service', value: 'service' },
        { label: 'Covoiturage', value: 'covoiturage' },
        { label: 'Colocation temporaire', value: 'colocation-temporaire' },
        { label: 'Aide bricolage', value: 'aide-bricolage' },
        { label: 'Autre', value: 'autre' },
      ],
    },
    {
      name: 'prix',
      type: 'number',
      label: 'Prix (€)',
      min: 0,
      admin: {
        description: "0 = gratuit. Laissez vide si le prix n'est pas indiqué.",
        position: 'sidebar',
      },
    },
    {
      name: 'paroisse',
      type: 'relationship',
      label: 'Paroisse',
      relationTo: 'paroisses',
      required: true,
      hasMany: false,
    },
    {
      name: 'auteur',
      type: 'relationship',
      label: 'Auteur',
      relationTo: 'utilisateurs',
      required: true,
      access: {
        read: canReadModerationField,
        update: canReadModerationField,
        create: canReadModerationField,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Assigné automatiquement au créateur.',
      },
    },
    {
      name: 'image',
      type: 'text',
      label: 'Photo (URL)',
      admin: {
        position: 'sidebar',
        description: 'URL de la photo hébergée sur Supabase Storage — JPEG, PNG ou WebP, 5 Mo max.',
      },
    },
    {
      name: 'dateExpiration',
      type: 'date',
      label: "Date d'expiration",
      required: true,
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description:
          'Max 30 jours après la publication. Passée cette date, le statut passe à expirée.',
      },
    },
    {
      name: 'datePublication',
      type: 'date',
      label: 'Date de publication',
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'statut',
      type: 'select',
      label: 'Statut',
      required: true,
      defaultValue: 'en_attente',
      options: [
        { label: 'En attente', value: 'en_attente' },
        { label: 'Publiée', value: 'publiee' },
        { label: 'Rejetée', value: 'rejetee' },
        { label: 'Expirée', value: 'expiree' },
        { label: 'Retirée par auteur', value: 'retiree_auteur' },
        { label: 'Retirée par modération', value: 'retiree_moderation' },
      ],
    },
    {
      name: 'raisonRejet',
      type: 'text',
      label: 'Raison du rejet',
      access: {
        read: canReadModerationField,
        update: canReadModerationField,
        create: canReadModerationField,
      },
      admin: {
        position: 'sidebar',
        description: "Visible par l'auteur uniquement (via message en front).",
      },
    },
    {
      name: 'nbSignalements',
      type: 'number',
      label: 'Nombre de signalements',
      defaultValue: 0,
      access: {
        read: canReadModerationField,
        update: canReadModerationField,
        create: canReadModerationField,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'premiereAnnonce',
      type: 'checkbox',
      label: 'Première annonce',
      defaultValue: false,
      access: {
        read: canReadModerationField,
        update: canReadModerationField,
        create: canReadModerationField,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: "Auto-détecté : true si c'est la première annonce de l'auteur.",
      },
    },
    {
      name: 'badwordDetected',
      type: 'checkbox',
      label: 'Badword détecté',
      defaultValue: false,
      access: {
        read: canReadModerationField,
        update: canReadModerationField,
        create: canReadModerationField,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Auto-détecté : true si des mots interdits ont été trouvés dans le contenu.',
      },
    },
  ],
}

export default PetitesAnnonces
