import type { CollectionBeforeChangeHook, CollectionBeforeValidateHook } from 'payload'
import { ValidationError } from 'payload'

import { isPretre, isSuperAdmin } from '../lib/payload/access'

type UserArg = Parameters<typeof isPretre>[0]

interface VieParoisseData {
  id?: string | number
  type?: string
  nomPrincipal?: string
  nomSecondaire?: string
  dateEvenement?: string
  photo?: unknown
  consentementPhoto?: boolean
  consentementPublication?: boolean
  statut?: string
  slug?: string
  commentairesInternes?: string
  [key: string]: unknown
}

/**
 * slugify — convertit une chaîne en slug URL-safe sans dépendance externe.
 * Normalise NFC→NFD, supprime les diacritiques, met en minuscules.
 */
export function slugify(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * sanitizeName — texte pur, 100 chars max.
 * Normalise unicode NFC, supprime les caractères de contrôle et balises HTML.
 */
export function sanitizeName(value: string): string {
  return value
    .normalize('NFC')
    .replace(/[\x00-\x1F\x7F-\x9F]/g, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100)
}

/**
 * beforeValidate : génère le slug `<type>-<nomPrincipal-slugifié>-<year>`
 * et garantit l'unicité en ajoutant un suffixe numérique en cas de collision.
 */
export const generateSlugVieParoisse: CollectionBeforeValidateHook = async ({
  data,
  req,
  operation,
  originalDoc,
}) => {
  if (!data) return data

  const d = data as VieParoisseData
  const orig = originalDoc as VieParoisseData | undefined

  // Sanitize names
  if (d.nomPrincipal) d.nomPrincipal = sanitizeName(d.nomPrincipal)
  if (d.nomSecondaire) d.nomSecondaire = sanitizeName(d.nomSecondaire)

  // Slug uniquement si champs disponibles
  const type = d.type ?? orig?.type
  const nomPrincipal = d.nomPrincipal ?? orig?.nomPrincipal
  const dateEvenement = d.dateEvenement ?? orig?.dateEvenement

  if (!type || !nomPrincipal) return data

  // Preserve slug on update if fields haven't changed
  if (operation === 'update' && orig?.slug) {
    const origDate = orig.dateEvenement
    const originalYear = origDate ? new Date(origDate).getFullYear() : new Date().getFullYear()
    const expectedBase = `${slugify(type)}-${slugify(nomPrincipal)}-${originalYear.toString()}`
    if (orig.slug.startsWith(expectedBase)) {
      return data
    }
  }

  const year = dateEvenement ? new Date(dateEvenement).getFullYear() : new Date().getFullYear()

  const base = `${slugify(type)}-${slugify(nomPrincipal)}-${year.toString()}`

  // Check uniqueness — fallback timestamp si toutes les tentatives sont épuisées
  let candidate = base
  let suffix = 2
  let found = false
  const MAX_SLUG_TRIES = 20
  for (let i = 0; i < MAX_SLUG_TRIES; i++) {
    const existing = await req.payload.find({
      collection: 'vie-paroisse',
      where: { slug: { equals: candidate } },
      limit: 1,
      depth: 0,
    })
    const firstDoc = existing.docs[0] as VieParoisseData | undefined
    const isOwnDoc =
      operation === 'update' &&
      existing.docs.length === 1 &&
      String(firstDoc?.id) === String(orig?.id)

    if (existing.docs.length === 0 || isOwnDoc) {
      found = true
      break
    }
    candidate = `${base}-${suffix.toString()}`
    suffix++
  }

  if (!found) {
    candidate = `${base}-${Date.now().toString(36)}`
  }

  d.slug = candidate
  return data
}

/**
 * beforeChange : validations métier et warnings RGPD.
 * - Refuse les dates futures (dateEvenement > aujourd'hui)
 * - Warning si photo présente sans consentement
 * - Warning si mariage sans nomSecondaire
 * - Logique publication directe pretre
 */
export const validateVieParoisse: CollectionBeforeChangeHook = ({
  data,
  req,
  operation,
  originalDoc,
}) => {
  const warnings: string[] = []
  const d = data as VieParoisseData
  const orig = originalDoc as VieParoisseData | undefined

  // 1. Date future interdite
  if (d.dateEvenement) {
    const date = new Date(d.dateEvenement)
    const today = new Date()
    today.setHours(23, 59, 59, 999)
    if (date > today) {
      throw new ValidationError({
        errors: [
          {
            path: 'dateEvenement',
            message: "La date de l'événement ne peut pas être dans le futur.",
          },
        ],
      })
    }
    if (date.getFullYear() < 1900) {
      throw new ValidationError({
        errors: [
          {
            path: 'dateEvenement',
            message: "La date de l'événement ne peut pas être antérieure à 1900.",
          },
        ],
      })
    }
  }

  // 2. Warning photo sans consentement
  const photo = d.photo ?? orig?.photo
  const consentementPhoto = d.consentementPhoto ?? orig?.consentementPhoto
  if (photo && !consentementPhoto) {
    warnings.push('Photo uploadée mais consentement non obtenu — photo non publiée')
  }

  // 3. Warning mariage sans nomSecondaire
  const type = d.type ?? orig?.type
  const nomSecondaire = d.nomSecondaire ?? orig?.nomSecondaire
  if (type === 'mariage' && (!nomSecondaire || nomSecondaire.trim() === '')) {
    warnings.push('Mariage sans nom du second marié·e renseigné')
  }

  // Régénère les avertissements à partir de l'état courant (pas d'accumulation)
  d.commentairesInternes = warnings.length > 0 ? warnings.join(' | ') : undefined

  // 4. Logique publication directe pour pretre/super-admin
  const u = req.user as UserArg
  if (d.statut === 'published' && !isPretre(u) && !isSuperAdmin(u)) {
    d.statut = operation === 'update' ? (orig?.statut ?? 'draft') : 'draft'
  }

  return data
}
