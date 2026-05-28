import 'server-only'

import { createServerClient } from '@/lib/supabase/server'
import type { RoleId } from '@/lib/constants/roles'

/**
 * Mappe le rôle stocké en DB (Payload `utilisateurs.role`) vers le `RoleId`
 * compris par le shell UI du contributeur.
 *
 * DB → UI :
 *   super-admin         → super
 *   pretre              → pretre
 *   contributeur        → contributeur
 *   moderateur          → moderateur
 *   utilisateur-verifie → contributeur (degraded fallback : pas d'accès admin)
 *   utilisateur         → contributeur (degraded fallback)
 */
export function mapDbRoleToUi(dbRole: string | null | undefined): RoleId {
  switch (dbRole) {
    case 'super-admin':
      return 'super'
    case 'pretre':
      return 'pretre'
    case 'moderateur':
      return 'moderateur'
    case 'contributeur':
      return 'contributeur'
    default:
      // Rôle utilisateur/utilisateur-verifie : pas d'accès contributeur, mais
      // on map vers contributeur pour ne pas casser le shell. Le middleware
      // ne bloque pas ces rôles ici (à durcir plus tard si besoin).
      return 'contributeur'
  }
}

export type ContribUser = {
  /** Supabase auth UUID (`auth.users.id`). */
  id: string
  /** Payload `utilisateurs.id` (numeric, FK pour les autres collections). */
  payloadId: number | null
  email: string
  name: string
  role: RoleId
  rawRole: string | null
  photoUrl: string | null
  /** IDs des paroisses sur lesquelles le user (contributeur) peut publier. */
  paroisseIds: number[]
}

/**
 * Récupère l'utilisateur courant + son profil métier (Payload `utilisateurs`).
 * Retourne `null` si non authentifié. Retourne un objet partiel (rawRole=null)
 * si l'utilisateur existe côté auth mais n'a pas encore de ligne `utilisateurs`.
 */
export async function getCurrentUser(): Promise<ContribUser | null> {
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
    'Contributeur'

  const payloadId = (profile?.id as number | undefined) ?? null

  // M2M paroissesContrib via utilisateurs_rels
  let paroisseIds: number[] = []
  if (payloadId != null) {
    const { data: rels } = await supabase
      .from('utilisateurs_rels')
      .select('paroisses_id, path')
      .eq('parent_id', payloadId)
      .eq('path', 'paroissesContrib')
    paroisseIds = ((rels ?? []) as { paroisses_id: number | null }[])
      .map((r) => r.paroisses_id)
      .filter((id): id is number => typeof id === 'number')
  }

  return {
    id: user.id,
    payloadId,
    email: user.email ?? '',
    name: (profile?.nom as string | undefined) ?? fallbackName,
    role: mapDbRoleToUi((profile?.role as string | undefined) ?? null),
    rawRole: (profile?.role as string | undefined) ?? null,
    photoUrl: (profile?.photo_url as string | undefined) ?? null,
    paroisseIds,
  }
}
