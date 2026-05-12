import { z } from 'zod'

export const DEMARCHE_ICONES = [
  'water',
  'bread',
  'cross',
  'rings',
  'candle',
  'door',
  'dove',
  'flame',
] as const

export const DEMARCHE_CATEGORIES = ['sacrement', 'pastoral', 'accueil'] as const

export const DEMARCHE_AUDIENCES = [
  'enfant',
  'adolescent',
  'adulte',
  'famille',
  'endeuilles',
  'curieux',
  'tous',
] as const

export const DEMARCHE_URGENCES = ['urgent', 'standard'] as const

export const DEMARCHE_QUI_CONTACTER = ['pretre', 'eap', 'permanence', 'urgence-obseques'] as const

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const parcoursEtapeSchema = z.object({
  etape: z.string().min(1),
  description: z.string().min(1),
})

const lienComplementaireSchema = z.object({
  label: z.string().min(1),
  url: z.string().min(1),
  isExternal: z.boolean().optional(),
})

const faqEntrySchema = z.object({
  question: z.string().min(3),
  reponse: z.string().min(3),
})

const baseDemarcheShape = {
  slug: z.string().regex(slugRegex, 'slug doit être en kebab-case minuscule'),
  titre: z.string().min(1),
  sousTitre: z.string().min(1),
  icone: z.enum(DEMARCHE_ICONES),
  categorie: z.enum(DEMARCHE_CATEGORIES),
  audience: z.array(z.enum(DEMARCHE_AUDIENCES)).min(1),
  urgence: z.enum(DEMARCHE_URGENCES),
  resume: z.string().min(10),
  prerequis: z.array(z.string()),
  parcours: z.array(parcoursEtapeSchema).min(1).max(7),
  quiContacter: z.enum(DEMARCHE_QUI_CONTACTER),
  delaiTypique: z.string().min(1),
  coutIndicatif: z.string().min(1).nullable(),
  documentsRequis: z.array(z.string()).max(8),
  liensComplementaires: z.array(lienComplementaireSchema),
  schemaFaq: z.array(faqEntrySchema).max(10),
}

const paroisseOverrideSchema = z
  .object({
    titre: z.string().min(1).optional(),
    sousTitre: z.string().min(1).optional(),
    resume: z.string().min(10).optional(),
    delaiTypique: z.string().min(1).optional(),
    coutIndicatif: z.string().min(1).nullable().optional(),
    quiContacter: z.enum(DEMARCHE_QUI_CONTACTER).optional(),
    parcours: z.array(parcoursEtapeSchema).min(1).max(7).optional(),
  })
  .strict()

export const demarcheSchema = z
  .object({
    ...baseDemarcheShape,
    paroisseSpecifique: z.record(z.string(), paroisseOverrideSchema).optional(),
  })
  .strict()

export const demarchesCatalogSchema = z.array(demarcheSchema)

export type Demarche = z.infer<typeof demarcheSchema>
export type DemarcheIcone = (typeof DEMARCHE_ICONES)[number]
export type DemarcheCategorie = (typeof DEMARCHE_CATEGORIES)[number]
export type DemarcheAudience = (typeof DEMARCHE_AUDIENCES)[number]
export type DemarcheUrgence = (typeof DEMARCHE_URGENCES)[number]
export type DemarcheQuiContacter = (typeof DEMARCHE_QUI_CONTACTER)[number]
