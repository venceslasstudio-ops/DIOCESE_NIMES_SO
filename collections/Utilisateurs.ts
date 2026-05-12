import type { CollectionConfig } from 'payload'

import { supabaseAuthStrategy } from '../lib/auth/supabaseStrategy'
import {
  fieldSuperAdminOnly,
  fieldSuperAdminOrModerateur,
  isModerateur,
  isSuperAdmin,
} from '../lib/payload/access'

/**
 * Utilisateurs — bridge Supabase Auth ↔ Payload (RBAC complet).
 *
 * Source de vérité : Supabase `auth.users` (JWT validé via supabaseStrategy).
 * Payload porte les champs métier (rôle, paroisse principale, paroisses
 * contributeur, prefs notifs, soft delete RGPD).
 *
 * Story 1.7 — extension complète depuis le squelette de la story 1.4 :
 * - Ajout des champs métier (paroisse, paroissesContrib, photo, bio, etc.)
 * - Access control complet (read/create/update/delete + fieldAccess)
 * - Hooks beforeChange (anti-escalade, cohérence rôle/paroissesContrib)
 * - Hook afterChange (notification welcome — stub story 5.x)
 *
 * NOTE `photo` : déclaré `text` (URL) en attendant la promotion en
 * `relationship → medias` (story 1.8/1.9, cf. deferred-work).
 */
export const Utilisateurs: CollectionConfig = {
  slug: 'utilisateurs',
  auth: {
    disableLocalStrategy: true,
    strategies: [supabaseAuthStrategy],
  },
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['nom', 'email', 'role', 'paroisse', 'verifie', 'archived'],
    description: 'Comptes utilisateurs (bridge Supabase). RBAC + access control multi-paroisse.',
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user) || user.role === 'pretre' || isModerateur(user)) return true
      // Sinon : son propre doc uniquement.
      return { id: { equals: user.id } }
    },
    create: ({ req: { user } }) => isSuperAdmin(user),
    update: ({ req: { user } }) => {
      if (!user) return false
      if (isSuperAdmin(user)) return true
      // Modérateur : peut updater n'importe qui (champ `verifie` filtré
      // par fieldAccess plus bas).
      if (isModerateur(user)) return true
      // Sinon : seulement soi-même.
      return { id: { equals: user.id } }
    },
    delete: ({ req: { user }, id }) => {
      if (!user) return false
      if (isSuperAdmin(user)) return true
      // Auto-suppression (pipeline RGPD story 6.7).
      // NOTE : `id` est undefined au niveau list-level (DELETE many).
      // Le check ne fonctionne donc que via DELETE par id, ce qui est
      // le comportement voulu (pas de suppression batch par un user).
      return id !== undefined && String(id) === String(user.id)
    },
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, req, operation }) => {
        if (operation !== 'update' || !originalDoc) return data
        const callingUser = req.user

        // Anti-escalade : seul un super-admin peut changer un `role`.
        if (data.role && data.role !== (originalDoc as Record<string, unknown>).role) {
          if (!isSuperAdmin(callingUser)) {
            throw new Error("Seul un super-admin peut modifier le rôle d'un utilisateur.")
          }
        }

        // Modification de `verifie` : super-admin OU modérateur uniquement.
        if (
          data.verifie !== undefined &&
          data.verifie !== (originalDoc as Record<string, unknown>).verifie &&
          !isSuperAdmin(callingUser) &&
          !isModerateur(callingUser)
        ) {
          throw new Error('Seul un super-admin ou un modérateur peut vérifier un compte.')
        }

        // Cohérence rôle ↔ paroissesContrib.
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const finalRole = data.role ?? (originalDoc as Record<string, unknown>).role
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        const finalContrib =
          data.paroissesContrib ?? (originalDoc as Record<string, unknown>).paroissesContrib
        if (finalRole === 'contributeur') {
          if (!Array.isArray(finalContrib) || finalContrib.length === 0) {
            throw new Error(
              'Un contributeur doit avoir au moins une paroisse dans `paroissesContrib`.',
            )
          }
        } else if (
          (finalRole === 'super-admin' || finalRole === 'pretre') &&
          Array.isArray(finalContrib) &&
          finalContrib.length > 0
        ) {
          // super-admin / pretre : on ignore paroissesContrib (vidé silencieusement).
          return { ...data, paroissesContrib: [] }
        }

        // Modérateur : restreint à ne modifier que `verifie`.
        if (isModerateur(callingUser) && !isSuperAdmin(callingUser)) {
          const allowedKeys = new Set(['verifie', 'id'])
          const forbidden = Object.keys(data).filter((k) => !allowedKeys.has(k))
          if (forbidden.length > 0) {
            throw new Error(
              `Un modérateur ne peut modifier que le champ 'verifie'. Champs refusés : ${forbidden.join(', ')}.`,
            )
          }
        }

        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (
          previousDoc &&
          (previousDoc as Record<string, unknown>).verifie !== true &&
          (doc as Record<string, unknown>).verifie === true
        ) {
          const userId = (doc as Record<string, unknown>).id as number
          const userEmail = (doc as Record<string, unknown>).email as string | undefined

          req.payload.logger.info(
            { userId, email: userEmail, op: 'verification.welcome' },
            'verification.welcome',
          )

          // Notification in-app
          try {
            const { createNotification } = await import('../lib/notifications/create-notification')
            await createNotification(req.payload, {
              userId,
              type: 'moderation',
              title: 'Bienvenue dans la communauté vérifiée !',
              body: "Tu peux maintenant commenter, réagir, t'inscrire aux événements...",
              url: '/parametres/verification',
              groupKey: `verification-welcome-${userId.toString()}`,
            })
          } catch (err) {
            req.payload.logger.warn({ err, userId }, 'verification.welcome-notification.failed')
          }

          // Revalidation cache parametres-summary
          try {
            const { revalidateTag } = await import('next/cache')
            revalidateTag(`parametres-summary:${userId.toString()}`)
          } catch (err) {
            req.payload.logger.warn({ err, userId }, 'verification.revalidate-tag.failed')
          }
        }
      },
    ],
  },
  fields: [
    {
      name: 'supabase_uid',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      access: { update: fieldSuperAdminOnly },
      admin: {
        readOnly: true,
        description: 'UUID Supabase auth.users.id — ne pas modifier.',
      },
    },
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
      index: true,
      access: { update: fieldSuperAdminOnly },
      admin: {
        description: 'Email source = Supabase. Modifier via flow Supabase dédié (changeEmail).',
      },
    },
    { name: 'nom', type: 'text', required: true, label: 'Nom complet' },
    {
      name: 'photoUrl',
      type: 'text',
      label: 'Photo de profil (URL ou path)',
      admin: {
        description: 'Sera converti en relation → medias en story 1.8/1.9 (cf. deferred-work).',
      },
    },
    {
      name: 'photoSaintSlug',
      type: 'text',
      label: 'Avatar saint (slug)',
      admin: { description: "Si pas de photo perso, slug de l'avatar saint (story 6.2)." },
    },
    {
      name: 'paroisse',
      type: 'relationship',
      relationTo: 'paroisses',
      label: "Paroisse principale d'appartenance",
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'utilisateur',
      access: { update: fieldSuperAdminOnly },
      options: [
        { label: 'Super-admin', value: 'super-admin' },
        { label: 'Prêtre', value: 'pretre' },
        { label: 'Contributeur', value: 'contributeur' },
        { label: 'Modérateur', value: 'moderateur' },
        { label: 'Utilisateur vérifié', value: 'utilisateur-verifie' },
        { label: 'Utilisateur', value: 'utilisateur' },
      ],
      index: true,
    },
    {
      name: 'paroissesContrib',
      type: 'relationship',
      relationTo: 'paroisses',
      hasMany: true,
      access: { update: fieldSuperAdminOnly },
      admin: {
        description: 'Paroisses sur lesquelles ce contributeur peut publier.',
        condition: (data) => (data as Record<string, unknown>).role === 'contributeur',
      },
    },
    {
      name: 'bio',
      type: 'textarea',
      maxLength: 500,
      label: 'Bio (≤ 500 caractères)',
    },
    {
      name: 'champsCustom',
      type: 'json',
      label: 'Champs custom (placeholder v2)',
    },
    {
      name: 'verifie',
      type: 'checkbox',
      defaultValue: false,
      label: 'Compte vérifié',
      access: { update: fieldSuperAdminOrModerateur },
    },
    {
      name: 'pushSubscription',
      type: 'json',
      label: 'Web Push subscription',
      admin: {
        hidden: true,
        description: 'Géré par story 5.1 (Web Push). Non affiché en admin.',
      },
    },
    {
      name: 'notifPrefs',
      type: 'json',
      label: 'Préférences notifications',
      defaultValue: {
        annonces: true,
        homelies: true,
        evenements: true,
        communaute: true,
        benevolat: true,
      },
    },
    {
      name: 'appearancePrefs',
      type: 'json',
      label: "Préférences d'apparence",
      defaultValue: {
        version: 1,
        theme: 'auto',
        textSize: 16,
        density: 'comfortable',
        reducedMotion: 'auto',
        liturgicalPaletteOpt: true,
      },
      admin: {
        hidden: true,
        description:
          "Géré par l'API /api/preferences/appearance (story 6.4). Non affiché en admin.",
      },
    },
    {
      name: 'privacyPrefs',
      type: 'json',
      label: 'Préférences confidentialité',
      defaultValue: {
        version: 1,
        profileVisibility: 'paroisse',
        messageFromWhom: 'paroisse',
        vieParoisseDisplay: 'initial',
        searchableInDirectory: false,
        showInBenevolatBoard: true,
        allowComments: true,
        cookies: { analytics: true, preferences: true },
      },
      admin: {
        hidden: true,
        description: "Géré par l'API /api/preferences/privacy (story 6.6). Non affiché en admin.",
      },
    },
    {
      name: 'warningsCount',
      type: 'number',
      defaultValue: 0,
      label: 'Nombre de warnings',
      access: { read: fieldSuperAdminOrModerateur, update: fieldSuperAdminOrModerateur },
    },
    {
      name: 'suspendedUntil',
      type: 'date',
      label: 'Suspendu jusqu\u2019à',
      access: { read: fieldSuperAdminOrModerateur, update: fieldSuperAdminOrModerateur },
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'emailDigestOptIn',
      type: 'checkbox',
      defaultValue: false,
      label: 'Recevoir le digest hebdomadaire',
    },
    {
      name: 'iosInstallDismissedAt',
      type: 'date',
      label: 'Installation iOS — dismiss',
      admin: {
        hidden: true,
        description:
          'Géré par /api/install-prompt/dismiss (story 7.3). Horodatage du dernier refus de la mini-fiche d’installation iOS PWA.',
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'acceptedCguVersion',
      type: 'text',
      access: { update: fieldSuperAdminOnly },
    },
    {
      name: 'acceptedConfidentialiteVersion',
      type: 'text',
      access: { update: fieldSuperAdminOnly },
    },
    {
      name: 'archived',
      type: 'checkbox',
      defaultValue: false,
      label: 'Archivé (soft delete RGPD)',
      access: { update: fieldSuperAdminOnly },
    },
    {
      name: 'archivedAt',
      type: 'date',
      access: { update: fieldSuperAdminOnly },
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'deletionRequestedAt',
      type: 'date',
      access: { update: fieldSuperAdminOnly },
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Date de la demande de suppression (pour expiration 24h).',
      },
    },
    {
      name: 'pendingDeletionAt',
      type: 'date',
      access: { update: fieldSuperAdminOnly },
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Date de suppression prévue (now + 30j après confirmation).',
      },
    },
    {
      name: 'pendingDeletionToken',
      type: 'text',
      access: { update: fieldSuperAdminOnly },
      admin: {
        readOnly: true,
        description: 'JWT signé mono-usage pour confirmation suppression (24h).',
      },
    },
    {
      name: 'deletionConfirmedAt',
      type: 'date',
      access: { update: fieldSuperAdminOnly },
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description:
          "Date de confirmation par lien magique (après quoi le délai de 30j s'applique).",
      },
    },
  ],
}

export default Utilisateurs
