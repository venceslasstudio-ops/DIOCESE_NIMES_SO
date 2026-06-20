import 'server-only'

import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getEnv } from '@/lib/env'
import type { Role as UiRole } from '@/components/contributeur/primitives'
import type { Utilisateur } from '@/payload-types'

const ROLE_MAP: Partial<Record<Utilisateur['role'], UiRole>> = {
  'super-admin': 'super',
  pretre: 'pretre',
  moderateur: 'moderateur',
  contributeur: 'contributeur',
}

const DEMO_ROLES: UiRole[] = ['pretre', 'contributeur', 'moderateur', 'super']

export interface ContributorAccess {
  uiRole: UiRole
  /** Null uniquement en dev avec le fallback visuel `?role=`. */
  user: Utilisateur | null
  /** `?role=…` à propager sur les liens internes en mode démo, sinon ''. */
  roleQS: string
}

/**
 * Garde d'accès unique de l'espace contributeur (K7) — à appeler en tête
 * de CHAQUE page de `app/(contributeur)/c/**` (hors /c/connexion).
 *
 * - Production : exige une session avec un rôle staff (contributeur,
 *   moderateur, pretre, super-admin). Redirige vers `/c/connexion?next=…`
 *   sans session, vers `/` si le rôle est insuffisant (utilisateur simple).
 * - Dev : `?role=` reste utilisable sans session (mode démo, tests visuels).
 * - `opts.roles` restreint la page à un sous-ensemble de rôles UI
 *   (ex. `['super']` pour /c/parametres) — redirige vers /c sinon.
 */
export async function requireContributorAccess(
  devRoleParam?: string,
  opts: { roles?: UiRole[]; nextPath?: string } = {},
): Promise<ContributorAccess> {
  const user = await getCurrentUser()

  let uiRole: UiRole | null = null
  let roleQS = ''

  if (user) {
    uiRole = ROLE_MAP[user.role] ?? null
    if (!uiRole) redirect('/?error=forbidden')
  } else {
    if (getEnv().NODE_ENV === 'production') {
      const next = opts.nextPath ? `?next=${encodeURIComponent(opts.nextPath)}` : ''
      redirect(`/c/connexion${next}`)
    }
    const raw = devRoleParam && DEMO_ROLES.includes(devRoleParam as UiRole) ? devRoleParam : null
    // Dev sans session ni ?role= : démo prêtre par défaut (comportement
    // historique du dashboard), liens internes porteurs du rôle simulé.
    uiRole = (raw ?? 'pretre') as UiRole
    roleQS = `?role=${uiRole}`
  }

  if (opts.roles && !opts.roles.includes(uiRole)) redirect(`/c${roleQS}`)

  return { uiRole, user, roleQS }
}
