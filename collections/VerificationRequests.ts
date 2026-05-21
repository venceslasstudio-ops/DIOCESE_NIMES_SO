import type { CollectionConfig } from 'payload'

import { isModerateur, isSuperAdmin } from '../lib/payload/access'

export const VerificationRequests: CollectionConfig = {
  slug: 'verification-requests',
  labels: { singular: 'Demande de vérification', plural: 'Demandes de vérification' },
  admin: {
    useAsTitle: 'nomComplet',
    defaultColumns: ['user', 'nomComplet', 'paroisseFrequentee', 'status', 'createdAt'],
    description: 'Demandes de vérification de compte (workflow actif).',
  },
  // Bug Payload v3 : la colonne `verification_requests_id` n'a jamais été
  // ajoutée à la table `payload_locked_documents_rels` lors de l'introduction
  // de cette collection. Toute opération qui déclenche le check de lock fail
  // avec « column ... verification_requests_id does not exist ».
  // Désactiver le lock évite le query buggué — la collection est de toute
  // façon écrite par un seul moderateur à la fois via l'API admin.
  lockDocuments: false,
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || isModerateur(user)) return true
      // Owner only (sa propre request)
      return {
        user: {
          equals: user.id,
        },
      }
    },
    create: ({ req: { user } }) => {
      if (!user) return false
      // User authentifié non-vérifié uniquement
      return user.verifie !== true && user.role === 'utilisateur'
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      // Modérateurs et super-admin peuvent updater
      return isSuperAdmin(user) || isModerateur(user)
    },
    delete: ({ req: { user } }) => isSuperAdmin(user),
  },
  hooks: {
    beforeChange: [
      ({ data }) => {
        data.createdAt ??= new Date().toISOString()
        return data
      },
    ],
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      index: true,
      unique: true,
      admin: {
        readOnly: true,
        description: '1 demande active par utilisateur.',
      },
    },
    {
      name: 'paroisseFrequentee',
      type: 'relationship',
      relationTo: 'paroisses',
      required: true,
      label: 'Paroisse fréquentée',
    },
    {
      name: 'nomComplet',
      type: 'text',
      required: true,
      maxLength: 80,
      label: 'Nom complet vérifié',
    },
    {
      name: 'commentOnMeConnait',
      type: 'textarea',
      maxLength: 300,
      label: 'Comment on me connaît à la paroisse',
      admin: {
        description: 'Optionnel. Aide le modérateur à identifier la personne.',
      },
    },
    {
      name: 'sources',
      type: 'json',
      label: 'Sources / metadata',
      admin: {
        readOnly: true,
        description: "'onboarding', 'profil', 'qr-inauguration'…",
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'en_attente',
      index: true,
      options: [
        { label: 'En attente', value: 'en_attente' },
        { label: 'En traitement', value: 'en_traitement' },
        { label: 'Acceptée', value: 'accepte' },
        { label: 'Refusée', value: 'refuse' },
        { label: 'Retirée', value: 'retire' },
      ],
    },
    {
      name: 'traitePar',
      type: 'relationship',
      relationTo: 'utilisateurs',
      label: 'Traité par',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'motifRefus',
      type: 'textarea',
      maxLength: 500,
      label: 'Motif du refus',
      admin: {
        condition: (data) => (data as Record<string, unknown>).status === 'refuse',
      },
    },
    {
      name: 'noteModerateur',
      type: 'textarea',
      maxLength: 500,
      label: 'Note modérateur',
      access: {
        read: ({ req: { user } }) => isSuperAdmin(user) || isModerateur(user),
        update: ({ req: { user } }) => isSuperAdmin(user) || isModerateur(user),
      },
      admin: {
        description: 'Visible modérateurs uniquement.',
      },
    },
    {
      name: 'createdAt',
      type: 'date',
      admin: {
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'decidedAt',
      type: 'date',
      admin: {
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
        description: "Date d'acceptation ou de refus.",
      },
    },
  ],
}

export default VerificationRequests
