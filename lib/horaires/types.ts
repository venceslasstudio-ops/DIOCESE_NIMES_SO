export type CouleurLiturgique = 'vert' | 'violet' | 'blanc' | 'rouge' | 'rose' | 'noir'

export interface NextMassInfo {
  paroisseSlug: string
  paroisseNom: string
  paroisseCouleur: string | null
  paroisseLat: number | null
  paroisseLng: number | null
  paroisseAdresse: string | null
  /** ISO 8601 avec offset Europe/Paris */
  dateTime: string
  /** Type d'horaire (régulier hebdomadaire vs spécial événementiel). */
  source: 'regulier' | 'special'
  /** Nom court ("Messe dominicale", "Messe de semaine — mer.", "Vigile pascale"). */
  label: string
  /** Si `special`, lien optionnel vers la page événement détaillée. */
  eventSlug: string | null
  /** Couleur liturgique du jour, si calculable. */
  couleurLiturgique: CouleurLiturgique | null
  /** Saint ou fête du jour, si détecté via calendrier liturgique. */
  fete: string | null
  /** True si la messe est dans la fenêtre [now, now + 90 min]. */
  imminent: boolean
  /** True si messe est terminée au moment du calcul. */
  finished: boolean
}
