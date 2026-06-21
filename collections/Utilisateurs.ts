import type { CollectionConfig } from 'payload'
import slugify from 'slugify'

import { clerkAuthStrategy } from '../lib/auth/clerkStrategy'
import {
  fieldSelfOrSuperAdmin,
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
    strategies: [clerkAuthStrategy],
  },
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['nom', 'email', 'role', 'paroisse', 'verifie', 'archived'],
    description: 'Comptes utilisateurs (bridge Supabase). RBAC + access control multi-paroisse.',
  },
  // Bug Payload v3 (cf. VerificationRequests) — la query de check des locks
  // crash sur les collections récemment introduites parce que la table
  // payload_locked_documents_rels n'a pas toutes les FK. Désactiver le lock
  // évite que tout `payload.update({ collection: 'utilisateurs' })` ne 500
  // pendant le flow de vérification + dev-login.
  lockDocuments: false,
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
      /**
       * Génération automatique du slug lors de la première activation
       * du profil public. Le slug est verrouillé ensuite.
       */
      async ({ data, originalDoc, req, operation }) => {
        const isCreate = operation === 'create'
        const isUpdate = operation === 'update'
        if (!isCreate && (!isUpdate || !originalDoc)) return data

        const goingPublic = isCreate
          ? data.publicProfile === true
          : data.publicProfile === true &&
            (originalDoc as Record<string, unknown>).publicProfile !== true

        const hasSlug = isCreate
          ? !!data.slug
          : !!(data.slug ?? (originalDoc as Record<string, unknown>).slug)

        if (goingPublic && !hasSlug) {
          const nom: unknown = isCreate
            ? data.nom
            : (data.nom ?? (originalDoc as Record<string, unknown>).nom)
          if (typeof nom === 'string') {
            const base = slugify(nom, { lower: true, strict: true, trim: true })
            let slug = base
            let counter = 1
            const MAX = 20
            while (counter <= MAX) {
              const existing = await req.payload.find({
                collection: 'utilisateurs',
                where: { slug: { equals: slug } },
                limit: 1,
                depth: 0,
                overrideAccess: true,
              })
              if (existing.totalDocs === 0) break
              counter += 1
              slug = `${base}-${String(counter)}`
            }
            if (counter > MAX) {
              slug = `${base}-${Date.now().toString(36)}`
            }
            return { ...data, slug }
          }
        }
        return data
      },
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
      // Story 9.7 : synchronise les flags booléens dérivés des champs At
      ({ data }) => {
        const d = data as Record<string, unknown>
        d.cguAccepted = d.cguAcceptedAt != null
        d.confAccepted = d.confAcceptedAt != null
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
      async ({ doc, previousDoc, req }) => {
        const EQUIPE_FIELDS = new Set([
          'publicProfile',
          'archived',
          'suspendedUntil',
          'nom',
          'slug',
          'jobTitle',
          'photoUrl',
          'photoSaintSlug',
          'categoriePastorale',
          'ordreAffichage',
          'paroisse',
          'paroissesAffichagePublic',
        ])

        const prev = previousDoc as Record<string, unknown> | undefined
        const curr = doc as Record<string, unknown>

        const changed =
          !prev ||
          Array.from(EQUIPE_FIELDS).some(
            (field) => JSON.stringify(prev[field]) !== JSON.stringify(curr[field]),
          )

        if (changed) {
          try {
            const { revalidateTag } = await import('next/cache')
            revalidateTag('equipe:all')
            revalidateTag('sitemap:equipe')
            revalidateTag('utilisateurs')
            req.payload.logger.debug({ op: 'equipe.revalidate' }, 'equipe.cache.invalidated')
          } catch (err) {
            req.payload.logger.warn({ err }, 'equipe.revalidate-tag.failed')
          }
        }
      },
    ],
  },
  fields: [
    {
      // Colonne historiquement nommée `supabase_uid` (réutilisée pour stocker
      // l'ID Clerk lors de la migration auth — évite une migration DB).
      name: 'supabase_uid',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      access: { update: fieldSuperAdminOnly },
      admin: {
        readOnly: true,
        description: 'Identifiant Clerk (user_…) — source d’autorité auth. Ne pas modifier.',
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
      name: 'publicProfile',
      type: 'checkbox',
      defaultValue: false,
      label: 'Profil public',
      access: { update: fieldSuperAdminOrModerateur },
      admin: {
        description:
          'Si activé, le profil est visible sur /equipe/[slug]. Les prêtres sont activés par défaut (seed).',
      },
    },
    {
      name: 'jobTitle',
      type: 'text',
      maxLength: 80,
      label: 'Fonction / Titre',
      access: { update: fieldSelfOrSuperAdmin },
      admin: {
        description: 'Ex. « Curé de Bethléem », « Responsable catéchèse EAP NDE ».',
      },
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      label: 'Slug public (URL)',
      access: { update: fieldSuperAdminOnly },
      admin: {
        readOnly: true,
        description:
          'Généré automatiquement à la première activation du profil public. Verrouillé.',
      },
    },
    {
      name: 'ordreAffichage',
      type: 'number',
      defaultValue: 100,
      label: "Ordre d'affichage",
      access: { update: fieldSuperAdminOrModerateur },
      admin: { description: 'Pour le tri sur le trombinoscope (/equipe).' },
    },
    {
      name: 'categoriePastorale',
      type: 'select',
      label: 'Catégorie pastorale',
      options: [
        { label: 'Prêtre', value: 'pretre' },
        { label: 'Diacre', value: 'diacre' },
        { label: 'Religieux / Religieuse', value: 'religieux' },
        { label: 'Équipe Animation Pastorale', value: 'eap' },
        { label: 'Laïc engagé', value: 'laic' },
      ],
    },
    {
      name: 'bioPublique',
      type: 'textarea',
      maxLength: 2000,
      label: 'Biographie publique',
      admin: {
        description:
          'Biographie visible sur le profil public. HTML léger autorisé (même sanitize que Bio).',
      },
    },
    {
      name: 'dateOrdination',
      type: 'date',
      label: "Date d'ordination / de mission",
      admin: {
        date: { pickerAppearance: 'dayOnly' },
        description: 'Optionnel. Affiché discrètement sur le profil public.',
      },
    },
    {
      name: 'paroissesAffichagePublic',
      type: 'relationship',
      relationTo: 'paroisses',
      hasMany: true,
      label: 'Paroisses affichées sur le profil public',
      admin: {
        description: 'Si vide, utilise la paroisse principale + paroissesContrib comme fallback.',
      },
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
    // ─── Story 9.7 : champs d'acceptation légale détaillés ────────────────
    {
      name: 'cguAccepted',
      type: 'checkbox',
      defaultValue: false,
      label: 'CGU acceptées (dérivé)',
      admin: {
        readOnly: true,
        description: 'Dérivé de cguAcceptedAt. Ne pas modifier manuellement.',
      },
    },
    {
      name: 'cguAcceptedAt',
      type: 'date',
      label: 'CGU acceptées le',
      admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'cguAcceptedVersion',
      type: 'text',
      label: 'CGU version acceptée',
      admin: { readOnly: true },
    },
    {
      name: 'cguAcceptedIp',
      type: 'text',
      maxLength: 45,
      label: 'CGU IP acceptation',
      admin: { readOnly: true },
    },
    {
      name: 'cguAcceptedUserAgent',
      type: 'text',
      maxLength: 512,
      label: 'CGU User-Agent acceptation',
      admin: { readOnly: true },
    },
    {
      name: 'confAccepted',
      type: 'checkbox',
      defaultValue: false,
      label: 'Confidentialité acceptée (dérivé)',
      admin: {
        readOnly: true,
        description: 'Dérivé de confAcceptedAt. Ne pas modifier manuellement.',
      },
    },
    {
      name: 'confAcceptedAt',
      type: 'date',
      label: 'Confidentialité acceptée le',
      admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'confAcceptedVersion',
      type: 'text',
      label: 'Confidentialité version acceptée',
      admin: { readOnly: true },
    },
    {
      name: 'confAcceptedIp',
      type: 'text',
      maxLength: 45,
      label: 'Confidentialité IP acceptation',
      admin: { readOnly: true },
    },
    {
      name: 'confAcceptedUserAgent',
      type: 'text',
      maxLength: 512,
      label: 'Confidentialité User-Agent acceptation',
      admin: { readOnly: true },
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
