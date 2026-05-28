/**
 * État partagé entre le Server Action `requestMagicLink` et le formulaire
 * client. Vit dans un fichier séparé (ni `'use server'`, ni `'use client'`)
 * pour pouvoir être importé des deux côtés sans violer les contraintes
 * d'export des fichiers `'use server'` (qui n'autorisent que des fonctions
 * async exportées).
 */
export type LoginState = {
  ok: boolean
  error: string | null
  email: string | null
}

export const initialLoginState: LoginState = { ok: false, error: null, email: null }
