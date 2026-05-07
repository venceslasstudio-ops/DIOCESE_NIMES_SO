import 'server-only'

import { redirect } from 'next/navigation'

import { getCurrentUser } from './getCurrentUser'
import type { Utilisateur } from '@/payload-types'

export type Role = NonNullable<Utilisateur['role']>

/**
 * Exige un utilisateur connecté. Redirige vers `/connexion?next=...` sinon.
 * À utiliser dans les Server Components ou route handlers.
 */
export async function requireAuth(nextPath?: string): Promise<Utilisateur> {
  const user = await getCurrentUser()
  if (!user) {
    const next = nextPath ? `?next=${encodeURIComponent(nextPath)}` : ''
    redirect(`/connexion${next}`)
  }
  return user
}

/**
 * Exige un utilisateur avec l'un des rôles spécifiés. 401 (redirect connexion)
 * si non connecté ; 403 (redirect /) si rôle insuffisant.
 */
export async function requireRole(...roles: Role[]): Promise<Utilisateur> {
  const user = await requireAuth()
  if (!roles.includes(user.role)) {
    redirect('/?error=forbidden')
  }
  return user
}
