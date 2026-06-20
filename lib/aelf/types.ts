import { z } from 'zod'

/**
 * Schémas AELF — volontairement tolérants : l'API AELF renvoie `null`, `""`
 * ou omet des champs selon les jours (le psaume a souvent `titre: null`).
 * Toute sur-rigidité ici = page Prier morte un matin de fête. Les champs
 * texte optionnels sont normalisés en `null`, les champs requis en `''`.
 */

/** Chaîne nullable/absente → null */
const optionalText = z
  .string()
  .nullish()
  .transform((v) => (v && v.length > 0 ? v : null))

/** Chaîne nullable/absente → '' (pour les champs qu'on affiche toujours) */
const requiredText = z
  .string()
  .nullish()
  .transform((v) => v ?? '')

export const AelfLectureSchema = z.object({
  type: requiredText,
  refrain_psalmique: optionalText,
  ref_refrain: optionalText,
  titre: optionalText,
  contenu: requiredText,
  ref: optionalText,
  intro_lue: optionalText,
  verset_evangile: optionalText,
  ref_verset: optionalText,
})

export const AelfMesseSchema = z.object({
  nom: requiredText,
  lectures: z
    .array(AelfLectureSchema)
    .nullish()
    .transform((v) => v ?? []),
})

export const AelfInformationsSchema = z.object({
  date: z.string(),
  zone: requiredText,
  couleur: optionalText,
  /** Année du lectionnaire férial : "Paire" / "Impaire" */
  annee: optionalText,
  temps_liturgique: optionalText,
  semaine: optionalText,
  jour: optionalText,
  jour_liturgique_nom: optionalText,
  fete: optionalText,
  degre: optionalText,
  ligne1: optionalText,
  ligne2: optionalText,
  ligne3: optionalText,
  couleur2: optionalText,
  couleur3: optionalText,
})

export const AelfResponseSchema = z.object({
  informations: AelfInformationsSchema,
  messes: z
    .array(AelfMesseSchema)
    .nullish()
    .transform((v) => v ?? []),
})

export type AelfLecture = z.infer<typeof AelfLectureSchema>
export type AelfMesse = z.infer<typeof AelfMesseSchema>
export type AelfInformations = z.infer<typeof AelfInformationsSchema>
export type AelfResponse = z.infer<typeof AelfResponseSchema>

/* ─────────────────────────────────────────────────────────────
   Offices — Liturgie des Heures (laudes, vêpres, complies)
   Le contenu d'un office varie selon le jour : on valide la
   structure générale et on normalise le détail dans offices.ts.
   ───────────────────────────────────────────────────────────── */

export const OFFICES = [
  'lectures',
  'laudes',
  'tierce',
  'sexte',
  'none',
  'vepres',
  'complies',
] as const
export type OfficeName = (typeof OFFICES)[number]

export function isOfficeName(value: string): value is OfficeName {
  return (OFFICES as readonly string[]).includes(value)
}

/** Un psaume / cantique d'office : { reference, titre?, texte } */
export const AelfPsaumeSchema = z.object({
  reference: optionalText,
  titre: optionalText,
  texte: requiredText,
})
export type AelfPsaume = z.infer<typeof AelfPsaumeSchema>

export interface AelfOfficeResponse {
  informations: AelfInformations
  /** Bloc office brut (clé = nom de l'office), normalisé via offices.ts */
  raw: Record<string, unknown>
}

/* ─────────────────────────────────────────────────────────────
   Modèle normalisé pour le rendu (sections ordonnées)
   ───────────────────────────────────────────────────────────── */

export type OfficeSectionKind = 'texte' | 'hymne' | 'psaume' | 'lecture' | 'oraison'

export interface OfficeSection {
  id: string
  /** Libellé affiché ("Hymne", "Psaume 76", "Cantique de Zacharie"…) */
  label: string
  kind: OfficeSectionKind
  /** Référence biblique ou psautier ("Rm 8, 35.37", "94") */
  reference: string | null
  /** Antienne associée (psaumes et cantiques), HTML AELF */
  antienne: string | null
  /** Contenu HTML AELF */
  html: string
}
