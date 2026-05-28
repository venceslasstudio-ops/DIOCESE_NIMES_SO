export type CreateEvenementState = {
  ok: boolean
  error: string | null
  fieldErrors: Partial<
    Record<
      'titre' | 'description' | 'dateDebut' | 'dateFin' | 'categorie' | 'paroisseIds' | 'lieu',
      string
    >
  >
  values: {
    titre: string
    description: string
    dateDebut: string
    dateFin: string
    categorie: string
    paroisseIds: string[]
    lieu: string
    intent: 'draft' | 'publish'
  }
}

export const initialCreateEvenementState: CreateEvenementState = {
  ok: false,
  error: null,
  fieldErrors: {},
  values: {
    titre: '',
    description: '',
    dateDebut: '',
    dateFin: '',
    categorie: 'reunion',
    paroisseIds: [],
    lieu: '',
    intent: 'draft',
  },
}
