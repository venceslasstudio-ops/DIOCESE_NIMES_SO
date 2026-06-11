'use server'

// Server action du composer unifié /c/publier.
// Valide avec zod, construit le document par type puis `payload.create` avec
// `overrideAccess: false` : les access control et hooks des collections
// (badwords, autoSlug, assignAuteur, validateParoisseContrib, transitions de
// statut) s'appliquent tels quels.

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { TypedUser } from 'payload'
import { z } from 'zod'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'
import { TYPES_CONTENU, type TypeContenu } from '@/app/(contributeur)/c/publier/config'
import type { Utilisateur } from '@/payload-types'

export type PublierContenuResult = { ok: true } | { ok: false; error: string }

type Mode = 'draft' | 'publish'

// ── Lexical minimal : texte brut → root > paragraphs > text ────
// (même forme que scripts/seed/lib/lexical-from-markdown.ts ; validée par
// lib/payload/validate-lexical.ts — paragraph/text/linebreak autorisés)
interface LexicalTextNode {
  type: 'text'
  text: string
  format: 0
  detail: 0
  mode: 'normal'
  style: ''
  version: 1
}
interface LexicalParagraph {
  type: 'paragraph'
  children: (LexicalTextNode | { type: 'linebreak'; version: 1 })[]
  version: 1
  direction: null
  format: ''
  indent: 0
  textStyle: ''
  textFormat: 0
}

function textToLexical(text: string): { root: Record<string, unknown> } {
  const paragraphs = text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)

  const children: LexicalParagraph[] = (paragraphs.length > 0 ? paragraphs : ['']).map((p) => {
    const lines = p.split('\n')
    const nodes: LexicalParagraph['children'] = []
    lines.forEach((line, i) => {
      if (i > 0) nodes.push({ type: 'linebreak', version: 1 })
      nodes.push({
        type: 'text',
        text: line,
        format: 0,
        detail: 0,
        mode: 'normal',
        style: '',
        version: 1,
      })
    })
    return {
      type: 'paragraph',
      children: nodes,
      version: 1,
      direction: null,
      format: '',
      indent: 0,
      textStyle: '',
      textFormat: 0,
    }
  })

  return {
    root: { type: 'root', children, version: 1, direction: null, format: '', indent: 0 },
  }
}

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

const annonceSchema = z.object({
  titre: z
    .string()
    .trim()
    .min(3, 'Le titre doit faire au moins 3 caractères.')
    .max(120, 'Le titre ne peut pas dépasser 120 caractères.'),
  contenu: z.string().trim().min(10, 'Le contenu doit faire au moins 10 caractères.'),
  paroisse: z.coerce.number().int().positive('Choisissez une paroisse.'),
  categorie: z.enum(['annonce', 'evenement', 'besoin', 'offre', 'urgence']),
  dateExpiration: optional(localDate),
  lienExterne: optional(z.string().trim().regex(HTTPS_URL, 'Le lien doit commencer par https://.')),
})

const evenementSchema = z
  .object({
    titre: z
      .string()
      .trim()
      .min(3, 'Le titre doit faire au moins 3 caractères.')
      .max(120, 'Le titre ne peut pas dépasser 120 caractères.'),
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
  .refine((v) => !v.dateFin || v.dateFin >= v.dateDebut, {
    message: 'La date de fin doit être après le début.',
    path: ['dateFin'],
  })

const vieParoisseSchema = z.object({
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

const groupeSchema = z.object({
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

// ── Helpers ────────────────────────────────────────────────────
function formDataToRecord(formData: FormData): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {}
  for (const key of new Set(formData.keys())) {
    if (key === 'mode') continue
    const all = formData.getAll(key).filter((v): v is string => typeof v === 'string')
    out[key] = key === 'paroisses' ? all : (all[0] ?? '')
  }
  if (!('paroisses' in out)) delete out.paroisses
  return out
}

function firstZodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Certains champs sont invalides. Vérifiez votre saisie.'
}

function payloadErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'data' in err) {
    const data = (err as { data?: { errors?: { message?: string }[] } }).data
    const msg = data?.errors?.[0]?.message
    if (msg) return msg
  }
  if (err instanceof Error && err.message) return err.message
  return 'La publication a échoué. Réessayez dans un instant.'
}

// ── Action principale ──────────────────────────────────────────
export async function publierContenu(
  type: TypeContenu,
  formData: FormData,
): Promise<PublierContenuResult> {
  if (!TYPES_CONTENU.includes(type)) {
    return { ok: false, error: 'Type de contenu inconnu.' }
  }
  if (type === 'homelie') {
    // TODO(upload média) : la collection homelies exige un fichier audio —
    // création possible ici dès que l'upload Supabase Storage sera branché.
    return {
      ok: false,
      error: 'Le dépôt d’une homélie nécessite son fichier audio, bientôt disponible ici.',
    }
  }

  const user = await getCurrentUser()
  if (!user) {
    return {
      ok: false,
      error: 'Vous devez être connecté pour publier. Connectez-vous puis réessayez.',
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

  const { allowed } = await checkKVRateLimit(`c:publier:${String(user.id)}`, 20, 3600)
  if (!allowed) {
    return { ok: false, error: 'Beaucoup de publications d’un coup ! Réessayez dans une heure.' }
  }

  const mode: Mode = formData.get('mode') === 'draft' ? 'draft' : 'publish'
  const raw = formDataToRecord(formData)
  const payload = await getPayload()
  const payloadUser: TypedUser = user

  // NB : ces collections portent leur workflow dans le champ `statut` (pattern
  // historique du projet) — on n'utilise pas le versionnement draft de Payload
  // (`draft: false` partout) pour ne pas créer de double état.
  try {
    let createdId: string | number

    switch (type) {
      case 'annonce': {
        const parsed = annonceSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        const created = await payload.create({
          collection: 'annonces',
          data: {
            titre: d.titre,
            contenu: textToLexical(d.contenu) as never,
            paroisse: d.paroisse,
            categorie: d.categorie,
            dateExpiration: d.dateExpiration ?? null,
            lienExterne: d.lienExterne ?? null,
            // validateStatutTransition force `draft` à la création pour un
            // contributeur — la soumission en relecture se fait juste après.
            statut: mode === 'publish' && canPublishDirect ? 'published' : 'draft',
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
        const parsed = evenementSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        const created = await payload.create({
          collection: 'evenements',
          data: {
            titre: d.titre,
            description: d.description ? (textToLexical(d.description) as never) : null,
            dateDebut: d.dateDebut,
            dateFin: d.dateFin ?? null,
            paroisses: d.paroisses,
            lieu: d.lieu ?? null,
            categorie: d.categorie,
            // Un contributeur soumet un brouillon qu'un prêtre publiera.
            statut: mode === 'publish' && canPublishDirect ? 'published' : 'draft',
          },
          user: payloadUser,
          overrideAccess: false,
          draft: false,
        })
        createdId = created.id
        break
      }

      case 'vie-paroisse': {
        const parsed = vieParoisseSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        const created = await payload.create({
          collection: 'vie-paroisse',
          data: {
            type: d.type,
            nomPrincipal: d.nomPrincipal,
            nomSecondaire: d.nomSecondaire ?? null,
            dateEvenement: d.dateEvenement,
            paroisse: d.paroisse,
            description: d.description ? (textToLexical(d.description) as never) : null,
            consentementPublication: d.consentementPublication,
            // TODO(upload média) : photo + consentementPhoto à la v2 du composer.
            consentementPhoto: false,
            // validateVieParoisse retombe sur `draft` si le rôle ne publie pas.
            statut: mode === 'publish' && canPublishDirect ? 'published' : 'draft',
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
        const parsed = groupeSchema.safeParse(raw)
        if (!parsed.success) return { ok: false, error: firstZodMessage(parsed.error) }
        const d = parsed.data
        const created = await payload.create({
          collection: 'groupes',
          data: {
            nom: d.nom,
            categorieGroupe: d.categorieGroupe,
            paroisse: d.paroisse,
            description: d.description ? (textToLexical(d.description) as never) : null,
            responsable: {
              nom: d.responsableNom,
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

    logger.info(
      { op: 'c.publier.create', type, id: createdId, userId: String(user.id), mode, role },
      'Contenu créé depuis le composer',
    )
  } catch (err) {
    const message = payloadErrorMessage(err)
    logger.warn(
      { op: 'c.publier.create.error', type, userId: String(user.id), error: message },
      'Échec de création depuis le composer',
    )
    return { ok: false, error: message }
  }

  revalidatePath('/c/contenu')
  redirect(`/c/contenu?type=${type}&created=1`)
}
