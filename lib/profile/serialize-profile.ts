import type { Utilisateur, Paroisse } from '@/payload-types'
import type { ProfileMe } from './profile-schema'
import { paroisseColor } from '@/lib/paroisses/colors'

function serializeParoisse(p: number | Paroisse | null | undefined): ProfileMe['paroisse'] {
  if (!p || typeof p === 'number') return null
  return {
    id: p.id,
    slug: p.slug,
    nom: p.nom,
    couleur: paroisseColor(p.slug) ?? '#9C3800',
  }
}

function serializeParoissesContrib(
  list: (number | Paroisse)[] | null | undefined,
): ProfileMe['paroissesContrib'] {
  if (!Array.isArray(list)) return []
  return list
    .filter((p): p is Paroisse => typeof p !== 'number')
    .map((p) => ({ id: p.id, slug: p.slug, nom: p.nom }))
}

export function serializeProfile(user: Utilisateur): ProfileMe {
  return {
    id: user.id,
    supabaseUid: user.supabase_uid,
    email: user.email,
    nom: user.nom,
    photoUrl: user.photoUrl ?? null,
    photoSaintSlug: user.photoSaintSlug ?? null,
    paroisse: serializeParoisse(user.paroisse),
    bio: user.bio ?? null,
    bioPublique: user.bioPublique ?? null,
    jobTitle: user.jobTitle ?? null,
    publicProfile: user.publicProfile ?? false,
    champsCustom: normalizeChampsCustom(user.champsCustom),
    role: user.role,
    verifie: user.verifie ?? false,
    paroissesContrib: serializeParoissesContrib(user.paroissesContrib),
    acceptedCguVersion: user.acceptedCguVersion ?? null,
    createdAt: user.createdAt,
  }
}

function normalizeChampsCustom(raw: unknown): Record<string, string> | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const result: Record<string, string> = {}
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string') result[k] = v
  }
  return Object.keys(result).length > 0 ? result : null
}
