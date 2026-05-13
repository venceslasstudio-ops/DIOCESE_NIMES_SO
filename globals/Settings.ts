import type { GlobalConfig } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

import { isSuperAdmin } from '../lib/payload/access'

/**
 * Settings — Global Payload (singleton).
 *
 * Source de vérité unique pour la config opérationnelle de l'app :
 * paroisse par défaut (visiteurs anonymes), numéro veille obsèques, DPO,
 * URLs externes diocèse / messes-info / AELF, mode maintenance.
 *
 * Story 1.5 — `defaultParish` reste null tant que la story 1.6 n'a pas
 * seedé les 5 paroisses (cf. Task 5.3 du story file).
 */
export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Réglages globaux',
  access: {
    read: () => true,
    update: ({ req: { user } }) => isSuperAdmin(user),
  },
  admin: {
    description:
      "Réglages globaux de l'application : paroisse par défaut, contacts d'urgence, URLs externes, maintenance.",
  },
  hooks: {
    afterChange: [
      () => {
        try {
          revalidateTag('settings')
          revalidatePath('/', 'layout')
        } catch {
          /* no-op hors request Next */
        }
      },
    ],
  },
  fields: [
    {
      name: 'defaultParish',
      type: 'relationship',
      relationTo: 'paroisses',
      required: false,
      admin: {
        description:
          'Paroisse affichée par défaut aux visiteurs anonymes (par défaut : Bethléem une fois seedée).',
      },
    },
    {
      name: 'urgencyPhone',
      type: 'text',
      label: 'Numéro veille obsèques',
      defaultValue: '06 08 93 81 07',
    },
    {
      name: 'urgencyLabel',
      type: 'text',
      label: "Libellé numéro d'urgence",
      defaultValue: 'Veille obsèques',
    },
    {
      name: 'dpoContact',
      type: 'text',
      label: 'Contact DPO',
      defaultValue: 'dpo@diocese-nimes.fr',
    },
    {
      name: 'dioceseDonationsUrl',
      type: 'text',
      label: 'URL dons diocèse',
      defaultValue: 'https://donnons-gard-catholique.fr',
    },
    {
      name: 'wpDioceseUrl',
      type: 'text',
      label: 'URL site diocèse (WordPress)',
      defaultValue: 'https://nimes-catholique.fr',
    },
    {
      name: 'messesInfoUrl',
      type: 'text',
      label: 'URL messes.info',
    },
    {
      name: 'aelfFallbackUrl',
      type: 'text',
      label: 'URL fallback AELF',
      defaultValue: 'https://www.aelf.org/office-messe',
    },
    {
      name: 'qrInvitationsEnabled',
      type: 'checkbox',
      label: 'Activer les invitations QR',
      defaultValue: false,
      admin: {
        description:
          'Désactivé par défaut. Activez manuellement avant chaque événement physique (inauguration, portes ouvertes, etc.). Sécurité par défaut.',
      },
    },
    {
      name: 'digestPilotEmails',
      type: 'json',
      label: 'Emails du groupe pilote (digest hebdomadaire)',
      admin: {
        description:
          'Destinataires additionnels (hors super-admins/prêtres) du digest hebdomadaire en phase pilote (story 5.7). Tableau JSON : `[{"email": "x@y.fr"}]`. Utilisé par /api/cron/newsletter-compose.',
      },
    },
    {
      name: 'digestAutoValidateAfterHours',
      type: 'number',
      label: 'Auto-validation du digest après (heures)',
      defaultValue: 0,
      min: 0,
      admin: {
        description:
          'Si > 0, un digest composé reste en attente_validation pendant N heures puis est auto-validé avant envoi (story 5.7). 0 = pas d’auto-validation.',
      },
    },
    {
      name: 'wpSyncEnabled',
      type: 'checkbox',
      label: 'Activer la synchronisation WordPress',
      defaultValue: false,
      admin: {
        description:
          'Désactivé par défaut (kill switch). Activez après coordination avec le diocèse et configuration des credentials WP.',
      },
    },
    {
      name: 'wpAuthMode',
      type: 'select',
      label: "Mode d'authentification WordPress",
      defaultValue: 'application-password',
      admin: {
        description:
          'Application Password (recommandé WP 5.6+), JWT (plugin tiers), ou Basic (dev uniquement).',
        condition: (data) => data.wpSyncEnabled === true,
      },
      options: [
        { label: 'Application Password (recommandé)', value: 'application-password' },
        { label: 'JWT (plugin JWT Authentication)', value: 'jwt' },
        { label: 'Basic (dev uniquement)', value: 'basic' },
      ],
    },
    {
      name: 'enableMaintenance',
      type: 'checkbox',
      label: 'Activer le mode maintenance',
      defaultValue: false,
    },
    {
      name: 'maintenanceMessage',
      type: 'richText',
      label: 'Message de maintenance',
    },
  ],
}

export default Settings
