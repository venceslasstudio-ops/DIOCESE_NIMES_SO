'use server'

// Server action du composer unifié /c/publier.
// Valide avec zod, construit le document par type puis `payload.create` avec
// `overrideAccess: false` : les access control et hooks des collections
// (badwords, autoSlug, assignAuteur, validateParoisseContrib, transitions de
// statut) s'appliquent tels quels.
//
// Contrat de robustesse (C2 audit 2026-06-13) : cette action ne throw JAMAIS.
// Tout échec (validation, auth, DB, drift) retourne `{ ok: false, error }`
// pour que le composer affiche l'erreur inline sans perdre la saisie.
// Le succès retourne `{ ok: true }` : la confirmation est rendue côté client
// (écran de succès M2), plus de redirect ni de `?created=1`.

import { revalidatePath } from 'next/cache'
import type { TypedUser } from 'payload'
import { z } from 'zod'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getEnv } from '@/lib/env'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'
import { textToLexical } from '@/lib/lexical/text-to-lexical'
import { TYPES_CONTENU, type TypeContenu } from '@/app/(contributeur)/c/publier/config'
import type { Utilisateur } from '@/payload-types'

export type PublierContenuResult = { ok: true } | { ok: false; error: string; code?: 'auth' }

type Mode = 'draft' | 'publish' | 'schedule'

/** Types qui supportent la programmation de publication. */
const SCHEDULABLE_TYPES: TypeContenu[] = ['annonce', 'evenement']

// ── Schémas zod par type ───────────────────────────────────────
const HTTPS_URL = /^https:\/\/[^\s<>"']+$/
const PHONE = /^\+?[\d\s\-.]{8,15}$/

const localDate = z
  .string()
  .min(1)
  .transform((v, ctx) => {
    const d = new Date(v)
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: 'custom', message: 'Date invalide.' })
      return z.NEVER
    }
    return d.toISOString()
  })

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), schema.optional())

/** Date de programmation : datetime-local valide ET strictement dans le futur. */
const datePublicationProgrammeeSchema = z
  .string({ error: 'Choisissez une date et une heure de publication.' })
  .min(1, 'Choisissez une date et une heure de publication.')
  .pipe(localDate)
  .refine((iso) => new Date(iso).getTime() > Date.now(), {
    message: 'La date de publication programmée doit être dans le futur.',
  })

const titreSchema = z
  .string()
  .trim()
  .min(3, 'Le titre doit faire au moins 3 caractères.')
  .max(120, 'Le titre ne peut pas dépasser 120 caractères.')

const annonceBase = z.object({
  titre: titreSchema,
  contenu: z.string().trim().min(10, 'Le contenu doit faire au moins 10 caractères.'),
  paroisse: z.coerce.number().int().positive('Choisissez une paroisse.'),
  categorie: z.enum(['annonce', 'evenement', 'besoin', 'offre', 'urgence']),
  dateExpiration: optional(localDate),
  lienExterne: optional(z.string().trim().regex(HTTPS_URL, 'Le lien doit commencer par https://.')),
})
const annonceSchema = annonceBase
// Brouillon (M10) : seul le titre est exigé — le reste se complète plus tard.
// Le contenu d'un brouillon peut être court (pas de min 10 caractères).
const annonceDraft = annonceBase.partial().extend({
  titre: titreSchema,
  contenu: optional(z.string().trim()),
})

const evenementBase = z.object({
  titre: titreSchema,
  dateDebut: localDate,
  dateFin: optional(localDate),
  paroisses: z
    .array(z.coerce.number().int().positive())
    .min(1, 'Choisissez au moins une paroisse.'),
  categorie: z.enum([
    'messe',
    'messe-speciale',
    'annulation-messe',
    'catechese',
    'reunion',
    'kermesse',
    'pelerinage',
    'concert',
    'formation',
    'adoration',
    'autre',
  ]),
  lieu: optional(z.string().trim().max(200, 'Le lieu ne peut pas dépasser 200 caractères.')),
  description: optional(z.string().trim()),
})
const evenementSchema = evenementBase.refine((v) => !v.dateFin || v.dateFin >= v.dateDebut, {
  message: 'La date de fin doit être après le début.',
  path: ['dateFin'],
})
const evenementDraft = evenementBase.partial().extend({ titre: titreSchema })

const vieParoisseBase = z.object({
  type: z.enum(['deces', 'mariage', 'bapteme']),
  nomPrincipal: z
    .string()
    .trim()
    .min(2, 'Le nom doit faire au moins 2 caractères.')
    .max(100, 'Le nom ne peut pas dépasser 100 caractères.'),
  nomSecondaire: optional(z.string().trim().max(100)),
  dateEvenement: localDate,
  paroisse: z.coerce.number().int().positive('Choisissez une paroisse.'),
  description: optional(z.string().trim()),
  consentementPublication: z.preprocess((v) => v === 'true' || v === true, z.boolean()),
  // Accord famille pour la photo — pertinent uniquement si une photo est jointe.
  consentementPhoto: z.preprocess((v) => v === 'true' || v === true, z.boolean()),
})
const vieParoisseSchema = vieParoisseBase
const vieParoisseDraft = vieParoisseBase.partial().extend({
  nomPrincipal: vieParoisseBase.shape.nomPrincipal,
})

const missionSchema = z.object({
  titre: z
    .string()
    .trim()
    .min(3, 'Le titre doit faire au moins 3 caractères.')
    .max(100, 'Le titre ne peut pas dépasser 100 caractères.'),
  description: optional(z.string().trim()),
  paroisse: z.coerce.number().int().positive('Choisissez une paroisse.'),
  categoriemission: z.enum([
    'eucharistie-malades',
    'nettoyage',
    'accueil',
    'animation-liturgique',
    'jardinage',
    'aide-administrative',
    'transport',
    'animation-enfants',
    'kermesse',
    'informatique',
    'autre',
  ]),
  urgence: z.enum(['normale', 'urgente']).default('normale'),
  dateDebut: optional(localDate),
  dateFin: optional(localDate),
  nbVolontairesMin: optional(z.coerce.number().int().min(1)),
  nbVolontairesMax: optional(z.coerce.number().int().min(1)),
})

const groupeBase = z.object({
  nom: z
    .string()
    .trim()
    .min(2, 'Le nom doit faire au moins 2 caractères.')
    .max(100, 'Le nom ne peut pas dépasser 100 caractères.'),
  categorieGroupe: z.enum([
    'chorale',
    'catechese',
    'scouts',
    'eap',
    'equipes-notre-dame',
    'saint-vincent',
    'jeunes',
    'seniors',
    'service',
    'liturgie',
    'autre',
  ]),
  paroisse: z.coerce.number().int().positive('Choisissez une paroisse.'),
  description: optional(z.string().trim()),
  responsableNom: z.string().trim().min(2, 'Le nom du responsable est requis.'),
  responsableEmail: optional(z.email('Email invalide.')),
  responsableTelephone: optional(
    z.string().trim().regex(PHONE, 'Format de téléphone invalide (ex. +33612345678).'),
  ),
})
const groupeSchema = groupeBase
const groupeDraft = groupeBase.partial().extend({ nom: groupeBase.shape.nom })

// Flux texte→TTS (K1) : le texte est la source, l'audio est généré par le
// cron generate-homelie-audio (hook queueHomelieAudio pose audioStatus).
const homelieSchema = z.object({
  titre: titreSchema,
  texte: z
    .string()
    .trim()
    .min(100, 'Le texte de l’homélie doit faire au moins 100 caractères pour générer l’audio.'),
  pretre: z.string().trim().min(2, 'Le nom du prêtre est requis.'),
  paroisse: z.coerce.number().int().positive('Choisissez une paroisse.'),
  date: localDate,
})

// Récurrence d'événements (K9) : champs de pilotage du composer, hors zod
// (z.object les ignore) — lus directement depuis le FormData.
const RECURRENCE_MAX_OCCURRENCES = 26

function buildRecurrenceDates(
  startIso: string,
  endDateStr: string,
  kind: 'weekly' | 'monthly',
): string[] {
  const start = new Date(startIso)
  const end = new Date(`${endDateStr}T23:59:59`)
  if (Number.isNaN(end.getTime()) || end <= start) return []
  const out: string[] = []
  const d = new Date(start)
  while (out.length < RECURRENCE_MAX_OCCURRENCES) {
    if (kind === 'weekly') d.setDate(d.getDate() + 7)
    else d.setMonth(d.getMonth() + 1)
    if (d > end) break
    out.push(d.toISOString())
  }
  return out
}

// ── Helpers ────────────────────────────────────────────────────
/** Clés réservées au pilotage de l'action — exclues du record zod. */
const CONTROL_KEYS = ['mode', 'datePublicationProgrammee', 'photoFile', 'photoAction']

function formDataToRecord(formData: FormData): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {}
  for (const key of new Set(formData.keys())) {
    if (CONTROL_KEYS.includes(key)) continue
    const all = formData.getAll(key).filter((v): v is string => typeof v === 'string')
    out[key] = key === 'paroisses' ? all : (all[0] ?? '')
  }
  if (!('paroisses' in out)) delete out.paroisses
  return out
}

// ── Photo (annonce / événement / vie-paroisse) ─────────────────
const PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp']

type PhotoAction = 'none' | 'keep' | 'replace' | 'remove'

/** Lit l'intention photo du formulaire (fichier compressé côté client). */
function getPhotoIntent(formData: FormData): { action: PhotoAction; file: File | null } {
  const raw = formData.get('photoAction')
  const action: PhotoAction = raw === 'keep' || raw === 'replace' || raw === 'remove' ? raw : 'none'
  const file = formData.get('photoFile')
  return { action, file: file instanceof File && file.size > 0 ? file : null }
}

class PhotoUploadError extends Error {}

/**
 * Crée le document medias depuis le fichier compressé client.
 * `overrideAccess: false` : l'access `create` de la collection medias
 * (super-admin/prêtre/contributeur) et ses hooks (MIME, taille, quota,
 * uploadedBy) s'appliquent tels quels.
 */
async function createPhotoMedia(
  payload: PayloadClient,
  user: TypedUser,
  file: File,
  category: 'image-annonce' | 'image-evenement' | 'photo-vie-paroisse',
  paroisseId: number | undefined,
  alt: string,
): Promise<number> {
  if (!PHOTO_MIMES.includes(file.type)) {
    throw new PhotoUploadError('La photo doit être au format JPEG, PNG ou WebP.')
  }
  const maxBytes = getEnv().MEDIAS_MAX_IMAGE_BYTES
  if (file.size > maxBytes) {
    const mb = (maxBytes / 1024 / 1024).toFixed(0)
    throw new PhotoUploadError(
      `La photo dépasse ${mb} Mo malgré la compression. Choisissez une image plus légère.`,
    )
  }
  const buffer = Buffer.from(await file.arrayBuffer())
  const created = await payload.create({
    collection: 'medias',
    data: {
      alt: alt.slice(0, 160) || 'Photo du composer',
      category,
      paroisse: paroisseId ?? null,
    },
    file: {
      data: buffer,
      mimetype: file.type,
      name: file.name || 'photo.webp',
      size: buffer.length,
    },
    user,
    overrideAccess: false,
  })
  return created.id
}

/** Suppression best-effort d'un média orphelin (échec de création du doc). */
async function deleteOrphanMedia(payload: PayloadClient, id: number): Promise<void> {
  try {
    await payload.delete({ collection: 'medias', id, overrideAccess: true })
  } catch {
    // Un orphelin reste nettoyable depuis /admin — on ne masque pas l'erreur d'origine.
  }
}

function firstZodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Certains champs sont invalides. Vérifiez votre saisie.'
}

function payloadErrorMessage(err: unknown): string {
  // Drift DB : colonne date_publication_programmee ou valeur d'enum 'scheduled'
  // absente (migration 20260612_010000_scheduled_publication non appliquée).
  const raw = [
    err instanceof Error ? err.message : '',
    err instanceof Error && err.cause instanceof Error ? err.cause.message : '',
  ].join(' | ')
  if (
    /date_publication_programmee|invalid input value for enum enum_(annonces|_?evenements)/i.test(
      raw,
    )
  ) {
    return 'La programmation de publication n’est pas encore activée sur la base de données. Publiez sans programmer, ou réessayez après la mise à jour.'
  }
  if (err && typeof err === 'object' && 'data' in err) {
    const data = (err as { data?: { errors?: { message?: string }[] } }).data
    const msg = data?.errors?.[0]?.message
    if (msg) return msg
  }
  if (err instanceof Error && err.message) return err.message
  return 'La publication a échoué. Réessayez dans un instant.'
}

type PayloadClient = Awaited<ReturnType<typeof getPayload>>

/**
 * Paroisse de rattachement par défaut pour un brouillon minimal (M10) :
 * la collection exige une paroisse (champ DB requis, pas de migration ici),
 * on prend la première paroisse du contributeur, sinon la première de
 * l'ensemble — le brouillon reste éditable avant toute publication.
 */
async function fallbackParoisseId(payload: PayloadClient, user: Utilisateur): Promise<number> {
  if (user.role === 'contributeur') {
    const first = (user.paroissesContrib ?? [])[0]
    if (first) return typeof first === 'object' ? first.id : first
  }
  const { docs } = await payload.find({
    collection: 'paroisses',
    limit: 1,
    sort: 'id',
    overrideAccess: true,
  })
  const id = docs[0]?.id
  if (!id) throw new Error('Aucune paroisse disponible pour rattacher le brouillon.')
  return id
}

// ── Action principale ──────────────────────────────────────────
export async function publierContenu(
  type: TypeContenu,
  formData: FormData,
): Promise<PublierContenuResult> {
  // Garde-fou global : une server action qui throw fait tomber le composer
  // sur l'error boundary plein écran et détruit la saisie (crash C2).
  try {
    return await publierContenuInner(type, formData)
  } catch (err) {
    const message = payloadErrorMessage(err)
    logger.warn(
      { op: 'c.publier.unhandled', type, error: message },
      'Erreur inattendue dans publierContenu',
    )
    return { ok: false, error: message }
  }
}

async function publierContenuInner(
  type: TypeContenu,
  formData: FormData,
): Promise<PublierContenuResult> {
  if (!TYPES_CONTENU.includes(type)) {
    return { ok: false, error: 'Type de contenu inconnu.' }
  }

  const user = await getCurrentUser()
  if (!user) {
    return {
      ok: false,
      code: 'auth',
      error: 'Vous devez être connecté pour publier. Votre saisie est conservée.',
    }
  }

  const role: Utilisateur['role'] = user.role
  const canPublishDirect = role === 'pretre' || role === 'super-admin'
  const isContributeur = role === 'contributeur'
  if (!canPublishDirect && !isContributeur) {
    return { ok: false, error: 'Votre rôle ne permet pas de publier ce type de contenu.' }
  }
  if (type === 'groupe' && !canPublishDirect) {
    return { ok: false, error: 'Seuls les prêtres et les administrateurs créent des groupes.' }
  }

  // 60/h : une session de saisie réelle (secrétaire le lundi matin) dépasse
  // facilement 20 écritures création+édition confondues (M6).
  const { allowed, retryAfterSeconds } = await checkKVRateLimit(
    `c:publier:${String(user.id)}`,
    60,
    3600,
  )
  if (!allowed) {
    return {
      ok: false,
      error: `Beaucoup de publications d’un coup ! Réessayez dans ${String(Math.max(1, Math.ceil(retryAfterSeconds / 60)))} min.`,
    }
  }

  const modeRaw = formData.get('mode')
  const mode: Mode = modeRaw === 'draft' ? 'draft' : modeRaw === 'schedule' ? 'schedule' : 'publish'
  const isDraft = mode === 'draft'

  // ── Programmation : annonces/événements, rôles à publication directe ──
  let datePublicationProgrammee: string | null = null
  if (mode === 'schedule') {
    if (!SCHEDULABLE_TYPES.includes(type)) {
      return { ok: false, error: 'Ce type de contenu ne peut pas être programmé.' }
    }
    if (!canPublishDirect) {
      return {
        ok: false,
        error: 'La programmation est réservée aux prêtres et aux administrateurs.',
      }
    }
    const parsedDate = datePublicationProgrammeeSchema.safeParse(
      formData.get('datePublicationProgrammee'),
    )
    if (!parsedDate.success) return { ok: false, error: firstZodMessage(parsedDate.error) }
    datePublicationProgrammee = parsedDate.data
  }

  const raw = formDataToRecord(formData)
  const photoIntent = getPhotoIntent(formData)
  const payload = await getPayload()
  const payloadUser: TypedUser = user

  // NB : ces collections portent leur workflow dans le champ `statut` (pattern
  // historique du projet) — on n'utilise pas le versionnement draft de Payload
  // (`draft: false` partout). Conséquence M10 : les champs `required` des
  // collections s'appliquent aussi aux brouillons → un brouillon minimal
  // (titre seul) reçoit des fallbacks raisonnables, corrigés avant publication.
  // Photo : le média est créé d'abord ; si la création du document échoue
  // ensuite, le média orphelin est supprimé (best-effort) dans le catch.
  let uploadedPhotoId: number | null = null
  let docCreated = false
  try {
    let createdId: string | number

    switch (type) {
      case 'annonce': {
        const parsed = isDraft ? annonceDraft.safeParse(raw) : annonceSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        if (photoIntent.file) {
          uploadedPhotoId = await createPhotoMedia(
            payload,
            payloadUser,
            photoIntent.file,
            'image-annonce',
            d.paroisse,
            d.titre,
          )
        }
        const created = await payload.create({
          collection: 'annonces',
          data: {
            titre: d.titre,
            contenu: textToLexical(d.contenu ?? '') as never,
            paroisse: d.paroisse ?? (await fallbackParoisseId(payload, user)),
            photo: uploadedPhotoId,
            categorie: d.categorie ?? 'annonce',
            dateExpiration: d.dateExpiration ?? null,
            lienExterne: d.lienExterne ?? null,
            // validateStatutTransition force `draft` à la création pour un
            // contributeur — la soumission en relecture se fait juste après.
            // `scheduled` : publication différée par le cron publish-scheduled.
            statut:
              mode === 'schedule'
                ? 'scheduled'
                : mode === 'publish' && canPublishDirect
                  ? 'published'
                  : 'draft',
            datePublicationProgrammee,
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        createdId = created.id
        if (mode === 'publish' && isContributeur) {
          await payload.update({
            collection: 'annonces',
            id: createdId,
            data: { statut: 'review' },
            user: payloadUser,
            overrideAccess: false,
            draft: false,
          })
        }
        break
      }

      case 'evenement': {
        const parsed = isDraft ? evenementDraft.safeParse(raw) : evenementSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        if (photoIntent.file) {
          uploadedPhotoId = await createPhotoMedia(
            payload,
            payloadUser,
            photoIntent.file,
            'image-evenement',
            d.paroisses?.[0],
            d.titre,
          )
        }
        const created = await payload.create({
          collection: 'evenements',
          data: {
            titre: d.titre,
            image: uploadedPhotoId,
            description: d.description ? (textToLexical(d.description) as never) : null,
            // Brouillon sans date : on pose « maintenant », corrigé à l'édition.
            dateDebut: d.dateDebut ?? new Date().toISOString(),
            dateFin: d.dateFin ?? null,
            paroisses:
              d.paroisses && d.paroisses.length > 0
                ? d.paroisses
                : [await fallbackParoisseId(payload, user)],
            lieu: d.lieu ?? null,
            categorie: d.categorie ?? 'autre',
            // Un contributeur qui « Soumet » crée directement en `review`
            // (file de relecture du prêtre, K2) — pas de hook qui force draft
            // sur cette collection, une seule écriture suffit.
            // `scheduled` : publication différée par le cron publish-scheduled.
            statut:
              mode === 'schedule'
                ? 'scheduled'
                : mode === 'publish'
                  ? canPublishDirect
                    ? 'published'
                    : 'review'
                  : 'draft',
            datePublicationProgrammee,
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        createdId = created.id

        // ── Récurrence (K9) : crée la série en une fois ───────────────
        const recurrence = formData.get('recurrence')
        const recurrenceFin = formData.get('recurrenceFin')
        if (
          !isDraft &&
          d.dateDebut &&
          (recurrence === 'weekly' || recurrence === 'monthly') &&
          typeof recurrenceFin === 'string' &&
          recurrenceFin
        ) {
          const starts = buildRecurrenceDates(d.dateDebut, recurrenceFin, recurrence)
          const durationMs =
            d.dateFin && d.dateDebut
              ? new Date(d.dateFin).getTime() - new Date(d.dateDebut).getTime()
              : 0
          for (const start of starts) {
            // Best-effort : un échec d'occurrence n'annule pas la série déjà
            // créée (slug unique, validation…) — loggé, on continue.
            try {
              await payload.create({
                collection: 'evenements',
                data: {
                  titre: d.titre,
                  image: uploadedPhotoId,
                  description: d.description ? (textToLexical(d.description) as never) : null,
                  dateDebut: start,
                  dateFin:
                    durationMs > 0
                      ? new Date(new Date(start).getTime() + durationMs).toISOString()
                      : null,
                  paroisses:
                    d.paroisses && d.paroisses.length > 0
                      ? d.paroisses
                      : [await fallbackParoisseId(payload, user)],
                  lieu: d.lieu ?? null,
                  categorie: d.categorie ?? 'autre',
                  statut:
                    mode === 'schedule' ? 'scheduled' : canPublishDirect ? 'published' : 'review',
                  datePublicationProgrammee,
                },
                user: payloadUser,
                overrideAccess: false,
                draft: false,
              })
            } catch (err) {
              logger.warn({ err, start }, 'c.publier.recurrence.occurrence_failed')
            }
          }
        }
        break
      }

      case 'homelie': {
        const parsed = homelieSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        // Le hook queueHomelieAudio pose audioStatus='pending' : l'audio est
        // généré par le cron TTS, jamais inline (Vercel Hobby, K1).
        const created = await payload.create({
          collection: 'homelies',
          data: {
            titre: d.titre,
            transcript: textToLexical(d.texte) as never,
            pretre: d.pretre,
            paroisse: d.paroisse,
            date: d.date,
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        createdId = created.id
        break
      }

      case 'vie-paroisse': {
        const parsed = isDraft ? vieParoisseDraft.safeParse(raw) : vieParoisseSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        if (photoIntent.file) {
          uploadedPhotoId = await createPhotoMedia(
            payload,
            payloadUser,
            photoIntent.file,
            'photo-vie-paroisse',
            d.paroisse,
            d.nomPrincipal,
          )
        }
        const created = await payload.create({
          collection: 'vie-paroisse',
          data: {
            // Brouillon sans type : « baptême » par défaut, corrigé à l'édition.
            type: d.type ?? 'bapteme',
            nomPrincipal: d.nomPrincipal,
            nomSecondaire: d.nomSecondaire ?? null,
            dateEvenement: d.dateEvenement ?? new Date().toISOString(),
            paroisse: d.paroisse ?? (await fallbackParoisseId(payload, user)),
            description: d.description ? (textToLexical(d.description) as never) : null,
            photo: uploadedPhotoId,
            // Brouillon : pas de consentement implicite.
            consentementPublication: d.consentementPublication ?? false,
            // RGPD : l'accord famille ne vaut que si une photo est jointe.
            consentementPhoto: uploadedPhotoId !== null && d.consentementPhoto === true,
            // Contributeur qui « Soumet » → directement en `review` (K2) ;
            // validateVieParoisse clampe `published` pour les rôles qui ne
            // publient pas.
            statut: mode === 'publish' ? (canPublishDirect ? 'published' : 'review') : 'draft',
          },
          user: payloadUser,
          overrideAccess: false,
        })
        createdId = created.id
        break
      }

      case 'mission': {
        const parsed = missionSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        if (d.nbVolontairesMin && d.nbVolontairesMax && d.nbVolontairesMax < d.nbVolontairesMin) {
          return {
            ok: false,
            error: 'Le maximum de volontaires doit être au moins égal au minimum.',
          }
        }
        const created = await payload.create({
          collection: 'missions',
          data: {
            titre: d.titre,
            description: d.description ? (textToLexical(d.description) as never) : null,
            paroisse: d.paroisse,
            categoriemission: d.categoriemission,
            urgence: d.urgence,
            dateDebut: d.dateDebut ?? null,
            dateFin: d.dateFin ?? null,
            nbVolontairesMin: d.nbVolontairesMin ?? null,
            nbVolontairesMax: d.nbVolontairesMax ?? null,
            // Pas de brouillon pour les missions : statut métier directement.
            statut: 'ouverte',
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        createdId = created.id
        break
      }

      case 'groupe': {
        const parsed = isDraft ? groupeDraft.safeParse(raw) : groupeSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        const created = await payload.create({
          collection: 'groupes',
          data: {
            nom: d.nom,
            categorieGroupe: d.categorieGroupe ?? 'autre',
            paroisse: d.paroisse ?? (await fallbackParoisseId(payload, user)),
            description: d.description ? (textToLexical(d.description) as never) : null,
            responsable: {
              // Brouillon sans responsable : à compléter avant publication.
              nom: d.responsableNom ?? 'À préciser',
              email: d.responsableEmail ?? null,
              telephone: d.responsableTelephone ?? null,
            },
            actif: true,
            statut: mode === 'publish' ? 'published' : 'draft',
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        createdId = created.id
        break
      }

      default:
        return { ok: false, error: 'Type de contenu inconnu.' }
    }

    docCreated = true
    logger.info(
      { op: 'c.publier.create', type, id: createdId, userId: String(user.id), mode, role },
      'Contenu créé depuis le composer',
    )
  } catch (err) {
    if (uploadedPhotoId !== null && !docCreated) {
      await deleteOrphanMedia(payload, uploadedPhotoId)
    }
    const message = payloadErrorMessage(err)
    logger.warn(
      { op: 'c.publier.create.error', type, userId: String(user.id), error: message },
      'Échec de création depuis le composer',
    )
    return { ok: false, error: message }
  }

  revalidatePath('/c/contenu')
  return { ok: true }
}

// ── Édition in-app (M-édition) ─────────────────────────────────
// /c/publier?type=<type>&edit=<id> : le composer ré-ouvre un document
// existant et le met à jour via `payload.update` avec `user` +
// `overrideAccess: false` — access control et hooks (validateStatutTransition,
// validateParoisseContrib, badwords…) s'appliquent comme dans l'admin.

/** Types éditables dans le composer (l'homélie reste dans /admin). */
const EDITABLE_TYPES: TypeContenu[] = [
  'annonce',
  'evenement',
  'vie-paroisse',
  'mission',
  'groupe',
  'homelie',
]

export async function modifierContenu(
  type: TypeContenu,
  id: number,
  formData: FormData,
): Promise<PublierContenuResult> {
  try {
    return await modifierContenuInner(type, id, formData)
  } catch (err) {
    const message = payloadErrorMessage(err)
    logger.warn(
      { op: 'c.publier.update.unhandled', type, id, error: message },
      'Erreur inattendue dans modifierContenu',
    )
    return { ok: false, error: message }
  }
}

async function modifierContenuInner(
  type: TypeContenu,
  id: number,
  formData: FormData,
): Promise<PublierContenuResult> {
  if (!EDITABLE_TYPES.includes(type) || !Number.isInteger(id) || id <= 0) {
    return { ok: false, error: 'Contenu introuvable ou non modifiable ici.' }
  }

  const user = await getCurrentUser()
  if (!user) {
    return {
      ok: false,
      code: 'auth',
      error: 'Vous devez être connecté pour modifier ce contenu. Votre saisie est conservée.',
    }
  }
  const role: Utilisateur['role'] = user.role
  const canPublishDirect = role === 'pretre' || role === 'super-admin'
  if (!canPublishDirect && role !== 'contributeur') {
    return { ok: false, error: 'Votre rôle ne permet pas de modifier ce contenu.' }
  }

  const { allowed, retryAfterSeconds } = await checkKVRateLimit(
    `c:publier:${String(user.id)}`,
    60,
    3600,
  )
  if (!allowed) {
    return {
      ok: false,
      error: `Beaucoup de modifications d’un coup ! Réessayez dans ${String(Math.max(1, Math.ceil(retryAfterSeconds / 60)))} min.`,
    }
  }

  const modeRaw = formData.get('mode')
  const mode: Mode = modeRaw === 'draft' ? 'draft' : modeRaw === 'schedule' ? 'schedule' : 'publish'
  const isDraft = mode === 'draft'

  let datePublicationProgrammee: string | null = null
  if (mode === 'schedule') {
    if (!SCHEDULABLE_TYPES.includes(type) || !canPublishDirect) {
      return { ok: false, error: 'La programmation n’est pas disponible pour ce contenu.' }
    }
    const parsedDate = datePublicationProgrammeeSchema.safeParse(
      formData.get('datePublicationProgrammee'),
    )
    if (!parsedDate.success) return { ok: false, error: firstZodMessage(parsedDate.error) }
    datePublicationProgrammee = parsedDate.data
  }

  const raw = formDataToRecord(formData)
  const photoIntent = getPhotoIntent(formData)
  const payload = await getPayload()
  const payloadUser: TypedUser = user

  /** Champ relation photo à poser sur le doc (undefined = ne pas toucher). */
  const photoUpdate = async (
    category: 'image-annonce' | 'image-evenement' | 'photo-vie-paroisse',
    paroisseId: number | undefined,
    alt: string,
  ): Promise<number | null | undefined> => {
    if (photoIntent.action === 'remove') return null
    if (photoIntent.action === 'replace' && photoIntent.file) {
      return await createPhotoMedia(
        payload,
        payloadUser,
        photoIntent.file,
        category,
        paroisseId,
        alt,
      )
    }
    return undefined
  }

  let uploadedPhotoId: number | undefined | null
  let docUpdated = false
  try {
    switch (type) {
      case 'annonce': {
        const parsed = isDraft ? annonceDraft.safeParse(raw) : annonceSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        uploadedPhotoId = await photoUpdate('image-annonce', d.paroisse, d.titre)
        await payload.update({
          collection: 'annonces',
          id,
          data: {
            titre: d.titre,
            contenu: textToLexical(d.contenu ?? '') as never,
            ...(d.paroisse ? { paroisse: d.paroisse } : {}),
            ...(d.categorie ? { categorie: d.categorie } : {}),
            dateExpiration: d.dateExpiration ?? null,
            lienExterne: d.lienExterne ?? null,
            ...(uploadedPhotoId !== undefined ? { photo: uploadedPhotoId } : {}),
            statut:
              mode === 'schedule'
                ? 'scheduled'
                : mode === 'publish'
                  ? canPublishDirect
                    ? 'published'
                    : 'review'
                  : 'draft',
            datePublicationProgrammee,
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        break
      }

      case 'homelie': {
        const parsed = homelieSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        // queueHomelieAudio re-déclenche la synthèse si le texte a changé.
        await payload.update({
          collection: 'homelies',
          id,
          data: {
            titre: d.titre,
            transcript: textToLexical(d.texte) as never,
            pretre: d.pretre,
            paroisse: d.paroisse,
            date: d.date,
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        break
      }

      case 'evenement': {
        const parsed = isDraft ? evenementDraft.safeParse(raw) : evenementSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        uploadedPhotoId = await photoUpdate('image-evenement', d.paroisses?.[0], d.titre)
        await payload.update({
          collection: 'evenements',
          id,
          data: {
            titre: d.titre,
            description: d.description ? (textToLexical(d.description) as never) : null,
            ...(d.dateDebut ? { dateDebut: d.dateDebut } : {}),
            dateFin: d.dateFin ?? null,
            ...(d.paroisses && d.paroisses.length > 0 ? { paroisses: d.paroisses } : {}),
            lieu: d.lieu ?? null,
            ...(d.categorie ? { categorie: d.categorie } : {}),
            ...(uploadedPhotoId !== undefined ? { image: uploadedPhotoId } : {}),
            // Contributeur : l'édition soumise repart en relecture (K2).
            statut:
              mode === 'schedule'
                ? 'scheduled'
                : mode === 'publish'
                  ? canPublishDirect
                    ? 'published'
                    : 'review'
                  : 'draft',
            datePublicationProgrammee,
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        break
      }

      case 'vie-paroisse': {
        const parsed = isDraft ? vieParoisseDraft.safeParse(raw) : vieParoisseSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        uploadedPhotoId = await photoUpdate('photo-vie-paroisse', d.paroisse, d.nomPrincipal)
        const photoRetiree = uploadedPhotoId === null
        await payload.update({
          collection: 'vie-paroisse',
          id,
          data: {
            ...(d.type ? { type: d.type } : {}),
            nomPrincipal: d.nomPrincipal,
            nomSecondaire: d.nomSecondaire ?? null,
            ...(d.dateEvenement ? { dateEvenement: d.dateEvenement } : {}),
            ...(d.paroisse ? { paroisse: d.paroisse } : {}),
            description: d.description ? (textToLexical(d.description) as never) : null,
            ...(uploadedPhotoId !== undefined ? { photo: uploadedPhotoId } : {}),
            consentementPublication: d.consentementPublication ?? false,
            consentementPhoto: photoRetiree ? false : d.consentementPhoto === true,
            statut: mode === 'publish' && canPublishDirect ? 'published' : 'draft',
          },
          user: payloadUser,
          overrideAccess: false,
        })
        break
      }

      case 'mission': {
        const parsed = missionSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        if (d.nbVolontairesMin && d.nbVolontairesMax && d.nbVolontairesMax < d.nbVolontairesMin) {
          return {
            ok: false,
            error: 'Le maximum de volontaires doit être au moins égal au minimum.',
          }
        }
        await payload.update({
          collection: 'missions',
          id,
          data: {
            titre: d.titre,
            description: d.description ? (textToLexical(d.description) as never) : null,
            paroisse: d.paroisse,
            categoriemission: d.categoriemission,
            urgence: d.urgence,
            dateDebut: d.dateDebut ?? null,
            dateFin: d.dateFin ?? null,
            nbVolontairesMin: d.nbVolontairesMin ?? null,
            nbVolontairesMax: d.nbVolontairesMax ?? null,
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        break
      }

      case 'groupe': {
        const parsed = isDraft ? groupeDraft.safeParse(raw) : groupeSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        await payload.update({
          collection: 'groupes',
          id,
          data: {
            nom: d.nom,
            ...(d.categorieGroupe ? { categorieGroupe: d.categorieGroupe } : {}),
            ...(d.paroisse ? { paroisse: d.paroisse } : {}),
            description: d.description ? (textToLexical(d.description) as never) : null,
            responsable: {
              nom: d.responsableNom ?? 'À préciser',
              email: d.responsableEmail ?? null,
              telephone: d.responsableTelephone ?? null,
            },
            statut: mode === 'publish' ? 'published' : 'draft',
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        break
      }

      default:
        return { ok: false, error: 'Type de contenu inconnu.' }
    }

    docUpdated = true
    logger.info(
      { op: 'c.publier.update', type, id, userId: String(user.id), mode, role },
      'Contenu modifié depuis le composer',
    )
  } catch (err) {
    if (typeof uploadedPhotoId === 'number' && !docUpdated) {
      await deleteOrphanMedia(payload, uploadedPhotoId)
    }
    const message = payloadErrorMessage(err)
    logger.warn(
      { op: 'c.publier.update.error', type, id, userId: String(user.id), error: message },
      'Échec de modification depuis le composer',
    )
    return { ok: false, error: message }
  }

  revalidatePath('/c/contenu')
  return { ok: true }
}
