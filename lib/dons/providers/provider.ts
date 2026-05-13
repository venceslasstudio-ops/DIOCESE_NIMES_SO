export interface CampagneSource {
  externalId: string
  titre: string
  slug: string
  resume: string
  imageUrl?: string
  urlOfficielle: string
  montantCible?: number
  montantCollecte?: number
  dateDebut?: Date
  dateFin?: Date
  categorie: 'denier' | 'urgence' | 'mission' | 'projet' | 'autre'
  priorite: number
}

export interface CampagnesProvider {
  readonly name: 'api' | 'scraping' | 'noop'
  fetchActiveCampagnes(): Promise<CampagneSource[]>
  healthCheck(): Promise<{ ok: boolean; latencyMs: number }>
}
