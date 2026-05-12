import { canModerate } from '@/lib/payload/access'
import type { Utilisateur } from '@/payload-types'

type MaybeUser = Partial<Utilisateur> | null | undefined

export function canModerateUser(actor: MaybeUser, target: MaybeUser): boolean {
  if (!actor || !target) return false
  if (!canModerate(actor)) return false
  // Anti-self-moderate
  if (String(actor.id) === String(target.id)) return false
  return true
}
