/**
 * Types AELF — version allégée pour paroissien (pas de Zod runtime,
 * la validation se fait sur l'instance principale qui peuple la DB cache).
 * Ici on lit `aelf_cache.donnees` directement.
 */

export interface AelfLecture {
  type?: string
  refrain_psalmique?: string | null
  ref_refrain?: string | null
  titre?: string
  contenu?: string
  ref?: string | null
  intro_lue?: string | null
  verset_evangile?: string | null
  ref_verset?: string | null
}

export interface AelfMesse {
  nom?: string
  lectures?: AelfLecture[]
}

export interface AelfInformations {
  date: string
  zone: string
  couleur?: string | null
  annee?: string | null
  temps_liturgique?: string | null
  semaine?: string | null
  jour?: string | null
  jour_liturgique_nom?: string | null
  fete?: string | null
  degre?: string | null
  ligne1?: string | null
  ligne2?: string | null
  ligne3?: string | null
}

export interface AelfResponse {
  informations: AelfInformations
  messes?: AelfMesse[]
}

export type AelfResult = AelfResponse | { fallbackIframeUrl: string }
