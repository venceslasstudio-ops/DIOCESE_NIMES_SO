import { z } from 'zod';

export const AelfLectureSchema = z.object({
  type: z.string(),
  refrain_psalmique: z.string().nullable().optional(),
  ref_refrain: z.string().nullable().optional(),
  titre: z.string(),
  contenu: z.string(),
  ref: z.string().nullable().optional(),
  intro_lue: z.string().nullable().optional(),
  verset_evangile: z.string().nullable().optional(),
  ref_verset: z.string().nullable().optional(),
});

export const AelfMesseSchema = z.object({
  nom: z.string(),
  lectures: z.array(AelfLectureSchema),
});

export const AelfInformationsSchema = z.object({
  date: z.string(),
  zone: z.string(),
  couleur: z.string().nullable().optional(),
  annee: z.string().nullable().optional(),
  temps_liturgique: z.string().nullable().optional(),
  semaine: z.string().nullable().optional(),
  jour: z.string().nullable().optional(),
  jour_liturgique_nom: z.string().nullable().optional(),
  fete: z.string().nullable().optional(),
  degre: z.string().nullable().optional(),
  ligne1: z.string().nullable().optional(),
  ligne2: z.string().nullable().optional(),
  ligne3: z.string().nullable().optional(),
  couleur2: z.string().nullable().optional(),
  couleur3: z.string().nullable().optional(),
});

export const AelfResponseSchema = z.object({
  informations: AelfInformationsSchema,
  messes: z.array(AelfMesseSchema),
});

export type AelfLecture = z.infer<typeof AelfLectureSchema>;
export type AelfMesse = z.infer<typeof AelfMesseSchema>;
export type AelfInformations = z.infer<typeof AelfInformationsSchema>;
export type AelfResponse = z.infer<typeof AelfResponseSchema>;
