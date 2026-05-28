/**
 * État partagé entre le Server Action `submitIntention` et le formulaire client.
 * Fichier neutre (ni `'use server'`, ni `'use client'`) pour pouvoir être
 * importé des deux côtés.
 */
export type IntentionState = {
  ok: boolean
  error: string | null
  /** Snapshot des champs envoyés (utile pour repopuler en cas d'erreur). */
  values: {
    contenu: string
    paroisseSlug: string
    anonyme: boolean
  } | null
}

export const initialIntentionState: IntentionState = {
  ok: false,
  error: null,
  values: null,
}
