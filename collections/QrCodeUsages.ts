import type { CollectionConfig } from 'payload'

import { isPretre, isSuperAdmin } from '../lib/payload/access'

/**
 * QrCodeUsages — Audit trail de chaque scan/activation d'un QR code.
 *
 * Story 6.10 — traçabilité complète + anti-replay + anti-fraud.
 */
export const QrCodeUsages: CollectionConfig = {
  slug: 'qr-code-usages',
  labels: { singular: 'Usage QR Code', plural: 'Usages QR Codes' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['qrCode', 'user', 'usedAt', 'verificationGranted'],
    description:
      "Audit trail des activations QR. Un utilisateur ne peut activer un QR qu'une seule fois (contrainte composite).",
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      return isSuperAdmin(user) || isPretre(user)
    },
    create: () => false, // Créé uniquement par l'API interne
    update: () => false,
    delete: ({ req: { user } }) => isSuperAdmin(user),
  },
  indexes: [{ fields: ['qrCode', 'user'], unique: true }],
  fields: [
    {
      name: 'qrCode',
      type: 'relationship',
      relationTo: 'invitation-qr-codes' as const,
      required: true,
      index: true,
      label: 'QR Code',
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'utilisateurs',
      required: true,
      index: true,
      label: 'Utilisateur',
    },
    {
      name: 'ip',
      type: 'text',
      label: 'IP (anonymisée)',
      admin: { description: 'Dernier octet masqué (/24).' },
    },
    {
      name: 'userAgent',
      type: 'text',
      maxLength: 200,
      label: 'User-Agent',
      admin: { description: 'Tronqué à 200 caractères.' },
    },
    {
      name: 'usedAt',
      type: 'date',
      label: "Date d'utilisation",
      defaultValue: () => new Date().toISOString(),
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'verificationGranted',
      type: 'checkbox',
      defaultValue: false,
      label: 'Vérification accordée',
      admin: { description: 'False si rate-limited ou fraud détectée.' },
    },
    {
      name: 'verificationReason',
      type: 'text',
      label: "Motif d'activation",
      admin: { description: 'Explicatif (succès, replay, fraud, etc.).' },
    },
  ],
}

export default QrCodeUsages
