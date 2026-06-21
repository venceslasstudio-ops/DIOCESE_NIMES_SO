import 'server-only'

import type { BasePayload } from 'payload'

import type { Utilisateur } from '@/payload-types'

/**
 * Résout (ou crée à la volée) la ligne `utilisateurs` correspondant à un
 * userId Clerk. Source d'autorité = Clerk ; Payload garde le profil métier
 * (rôle, paroisse, vérification, ban) — d'où le find-or-create au 1er login,
 * équivalent de l'ancien callback Supabase.
 *
 * Note migration : on réutilise la colonne `supabase_uid` pour stocker l'ID
 * Clerk (évite une migration DB ; ~0 compte existant au moment de la bascule).
 * Champ relabellisé "Identifiant Clerk" dans l'admin.
 */
export async function resolveClerkUser(
  payload: BasePayload,
  clerkUserId: string,
): Promise<Utilisateur | null> {
  const { docs } = await payload.find({
    collection: 'utilisateurs',
    where: { supabase_uid: { equals: clerkUserId } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  if (docs[0]) return docs[0]

  // Pas encore de profil Payload → on le crée depuis le profil Clerk.
  const { clerkClient } = await import('@clerk/nextjs/server')
  const cc = await clerkClient()
  const cu = await cc.users.getUser(clerkUserId)
  const email =
    cu.primaryEmailAddress?.emailAddress ?? cu.emailAddresses[0]?.emailAddress ?? undefined
  if (!email) return null
  const nom = [cu.firstName, cu.lastName].filter(Boolean).join(' ').trim() || email

  try {
    return await payload.create({
      collection: 'utilisateurs',
      data: { supabase_uid: clerkUserId, email, nom, role: 'utilisateur', verifie: false },
      overrideAccess: true,
    })
  } catch {
    // Course possible (deux requêtes concurrentes au 1er login) : on re-cherche.
    const retry = await payload.find({
      collection: 'utilisateurs',
      where: { supabase_uid: { equals: clerkUserId } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
    return retry.docs[0] ?? null
  }
}
