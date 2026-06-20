import 'server-only'

import { requireRole } from '@/lib/auth/requireAuth'
import type { Role as UiRole } from '@/components/contributeur/primitives'
import type { Utilisateur } from '@/payload-types'

const DEV_ROLE_MAP: Record<string, UiRole> = {
  moderateur: 'moderateur',
  pretre: 'pretre',
  super: 'super',
  'super-admin': 'super',
}

export interface ModerationAccess {
  uiRole: UiRole
  /** Null uniquement en dev avec le fallback visuel `?role=`. */
  user: Utilisateur | null
}

/**
 * Garde d'accès des écrans de modération (`/c/moderation/**`).
 *
 * - Production : exige un utilisateur connecté avec rôle moderateur,
 *   pretre ou super-admin (redirige sinon).
 * - Dev (`NODE_ENV !== 'production'`) : si `?role=` est fourni, bypass
 *   l'auth pour les tests visuels, comme les dashboards `/c`.
 *
 * Retourne le rôle UI à passer aux primitives (`CTopBar`, `CNavbar`)
 * et l'utilisateur Payload courant le cas échéant.
 */
export async function requireModerationAccess(devRoleParam?: string): Promise<ModerationAccess> {
  if (process.env.NODE_ENV !== 'production' && devRoleParam) {
    const mapped = DEV_ROLE_MAP[devRoleParam]
    if (mapped) return { uiRole: mapped, user: null }
  }
  const user = await requireRole('moderateur', 'pretre', 'super-admin')
  const uiRole: UiRole =
    user.role === 'super-admin' ? 'super' : user.role === 'pretre' ? 'pretre' : 'moderateur'
  return { uiRole, user }
}
