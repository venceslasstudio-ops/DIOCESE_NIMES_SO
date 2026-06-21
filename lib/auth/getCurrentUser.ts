import 'server-only'

import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'

import { resolveClerkUser } from '@/lib/auth/resolveClerkUser'
import type { Utilisateur } from '@/payload-types'

/**
 * Retourne l'utilisateur Payload correspondant à la session Clerk courante,
 * ou `null` si non connecté. Memoizé par requête via React `cache()`.
 * Crée le profil Payload à la volée au premier login (cf. resolveClerkUser).
 */
export const getCurrentUser = cache(async (): Promise<Utilisateur | null> => {
  try {
    const { auth } = await import('@clerk/nextjs/server')
    const { userId } = await auth()
    if (!userId) return null

    const payload = await getPayload({ config })
    return await resolveClerkUser(payload, userId)
  } catch {
    return null
  }
})
