import { isModerateur, isSuperAdmin } from '@/lib/payload/access'
import type { Utilisateur } from '@/payload-types'

type MaybeUser =
  | (Partial<Utilisateur> & { id?: string | number; role?: string | null })
  | null
  | undefined

type TargetUser =
  | (Partial<Utilisateur> & {
      id?: string | number
      role?: string | null
      privacyPrefs?: unknown
      verifie?: boolean | null
      paroisse?: number | { id?: number } | null
    })
  | null
  | undefined

export function canSeeProfile(viewer: MaybeUser, target: TargetUser): boolean {
  if (!target) return false

  const targetVisibility = extractVisibility(target.privacyPrefs)

  if (targetVisibility === 'public') return true
  if (!viewer) return false
  if (String(viewer.id) === String((target as { id?: string | number }).id)) return true
  if (isSuperAdmin(viewer) || isModerateur(viewer)) return true

  if (targetVisibility === 'private') return false
  if (targetVisibility === 'verifies') return viewer.verifie === true
  if (targetVisibility === 'paroisse') {
    return viewer.verifie === true && sameParoisse(viewer, target)
  }

  return false
}

function extractVisibility(prefs: unknown): string {
  if (!prefs || typeof prefs !== 'object') return 'paroisse'
  const p = prefs as Record<string, unknown>
  const v = p.profileVisibility
  if (typeof v === 'string' && ['private', 'paroisse', 'verifies', 'public'].includes(v)) return v
  return 'paroisse'
}

function sameParoisse(
  a: MaybeUser & { paroisse?: number | { id?: number } | null },
  b: MaybeUser & { paroisse?: number | { id?: number } | null },
): boolean {
  const aId = extractParoisseId(a.paroisse)
  const bId = extractParoisseId(b.paroisse)
  return aId !== null && bId !== null && aId === bId
}

function extractParoisseId(p: number | { id?: number } | null | undefined): number | null {
  if (typeof p === 'number') return p
  if (p && typeof p === 'object' && 'id' in p) {
    const id = p.id
    if (typeof id === 'number') return id
  }
  return null
}
