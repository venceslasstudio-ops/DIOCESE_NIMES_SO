export type CreateDecesState = {
  ok: boolean
  error: string | null
  fieldErrors: Partial<
    Record<'nomPrincipal' | 'dateEvenement' | 'paroisseId' | 'description', string>
  >
  values: {
    nomPrincipal: string
    dateEvenement: string
    paroisseId: string
    description: string
    consentementPublication: boolean
    consentementPhoto: boolean
  }
}

export const initialCreateDecesState: CreateDecesState = {
  ok: false,
  error: null,
  fieldErrors: {},
  values: {
    nomPrincipal: '',
    dateEvenement: '',
    paroisseId: '',
    description: '',
    consentementPublication: false,
    consentementPhoto: false,
  },
}
