import 'server-only'

import { createServerClient } from '@/lib/supabase/server'

/**
 * Représentation minimaliste du paroissien connecté.
 * Si la ligne `utilisateurs` (Payload) n'existe pas encore, on retourne
 * un fallback construit depuis `auth.users` (email + metadata).
 */
export type ParoissienUser = {
  /** Supabase auth UUID (`auth.users.id`). */
  id: string
  /** Payload `utilisateurs.id` (numeric, FK), null si pas encore créée. */
  payloadId: number | null
  email: string
  name: string
  /** Rôle DB brut (`utilisateur`, `utilisateur-verifie`, etc.) ou null. */
  role: string | null
  photoUrl: string | null
}

/**
 * Récupère le paroissien courant + son profil métier (Payload `utilisateurs`).
 * Retourne `null` si non authentifié.
 *
 * Contrairement au contributeur, on ne bloque RIEN si la ligne n'existe pas :
 * un fidèle peut très bien être uniquement dans `auth.users` (par ex. fraichement
 * inscrit, en attente du premier upsert).
 */
export async function getCurrentUser(): Promise<ParoissienUser | null> {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('utilisateurs')
    .select('id, nom, role, photo_url')
    .eq('supabase_uid', user.id)
    .maybeSingle()

  const fallbackName =
    (user.user_metadata?.full_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'Paroissien'

  return {
    id: user.id,
    payloadId: (profile?.id as number | undefined) ?? null,
    email: user.email ?? '',
    name: (profile?.nom as string | undefined) ?? fallbackName,
    role: (profile?.role as string | undefined) ?? null,
    photoUrl: (profile?.photo_url as string | undefined) ?? null,
  }
}
