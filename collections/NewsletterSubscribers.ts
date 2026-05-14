import type { CollectionConfig } from 'payload'

import { isSuperAdmin, isPretre } from '../lib/payload/access'

export const NewsletterSubscribers: CollectionConfig = {
  slug: 'newsletter-subscribers',
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (typeof data.email === 'string') {
          return { ...data, email: data.email.toLowerCase() }
        }
        return data
      },
    ],
  },
  labels: { singular: 'Abonné newsletter', plural: 'Abonnés newsletter' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: [
      'email',
      'prenom',
      'paroissePrincipale',
      'status',
      'subscribedAt',
      'confirmedAt',
    ],
    description: 'Abonnés à la newsletter publique (double opt-in RGPD).',
  },
  access: {
    read: ({ req: { user } }) => isSuperAdmin(user) || isPretre(user),
    create: () => false,
    update: ({ req: { user } }) => isSuperAdmin(user),
    delete: ({ req: { user } }) => isSuperAdmin(user),
  },
  fields: [
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Email (index unique case-insensitive via migration).' },
    },
    {
      name: 'prenom',
      type: 'text',
      maxLength: 60,
      admin: { description: 'Prénom (optionnel, pour personnalisation).' },
    },
    {
      name: 'paroissePrincipale',
      type: 'relationship',
      relationTo: 'paroisses',
      hasMany: false,
      admin: { description: 'Paroisse préférée (optionnel).' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending_confirmation',
      index: true,
      options: [
        { label: 'En attente de confirmation', value: 'pending_confirmation' },
        { label: 'Confirmé', value: 'confirmed' },
        { label: 'Désabonné', value: 'unsubscribed' },
        { label: 'Bounce', value: 'bounced' },
      ],
      admin: { description: "Statut de l'abonnement." },
    },
    {
      name: 'confirmationToken',
      type: 'text',
      access: {
        read: ({ req: { user } }) => isSuperAdmin(user),
      },
      admin: {
        description: 'Token HMAC 24 char utilisé pour valider opt-in et désabonner.',
        condition: (_, siblingData) => siblingData.status !== 'confirmed',
      },
    },
    {
      name: 'source',
      type: 'select',
      required: true,
      defaultValue: 'page newsletter',
      options: [
        { label: 'Prompt installation iOS', value: 'iOS install prompt' },
        { label: 'Page newsletter', value: 'page newsletter' },
        { label: 'Pied de page', value: 'footer signup' },
        { label: 'Inscription compte', value: 'inscription compte' },
        { label: 'Admin', value: 'admin' },
      ],
      admin: { description: "Source d'acquisition (analytics)." },
    },
    {
      name: 'consentVersion',
      type: 'text',
      admin: { description: "Version du texte de consentement RGPD au moment de l'opt-in." },
    },
    {
      name: 'ipHash',
      type: 'text',
      admin: {
        description: "Hash (sel + IP) au moment de l'opt-in — trace RGPD, jamais l'IP brute.",
      },
    },
    {
      name: 'subscribedAt',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      index: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'confirmedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'unsubscribedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'bouncedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'lastEmailSentAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'lastEmailOpenedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'lastEmailBouncedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
  ],
}
