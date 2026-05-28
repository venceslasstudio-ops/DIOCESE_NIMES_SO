/**
 * État partagé entre `createAnnonceAction` (Server Action) et le form client.
 * Fichier neutre (ni 'use server' ni 'use client') pour pouvoir être importé
 * des deux côtés.
 */
export type CreateAnnonceState = {
  ok: boolean
  /** Erreur globale (auth, DB, etc.) */
  error: string | null
  /** Erreurs Zod par champ */
  fieldErrors: Partial<Record<'titre' | 'contenu' | 'paroisseId' | 'categorie', string>>
  /** Valeurs renvoyées en cas d'erreur pour repopuler le form */
  values: {
    titre: string
    contenu: string
    paroisseId: string
    categorie: string
    intent: 'draft' | 'publish'
  }
}

export const initialCreateAnnonceState: CreateAnnonceState = {
  ok: false,
  error: null,
  fieldErrors: {},
  values: {
    titre: '',
    contenu: '',
    paroisseId: '',
    categorie: 'annonce',
    intent: 'draft',
  },
}
