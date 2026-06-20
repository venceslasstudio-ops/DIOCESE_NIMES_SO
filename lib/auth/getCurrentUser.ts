import 'server-only'

import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'

import { createServerClient } from '@/lib/supabase/server'
import type { Utilisateur } from '@/payload-types'

/**
 * Retourne l'utilisateur Payload correspondant à la session Supabase
 * courante, ou `null` si non connecté. Memoizé par requête via React `cache()`
 * → un seul round-trip Supabase + Payload même si plusieurs Server Components
 * l'appellent dans le même tree.
 */
export const getCurrentUser = cache(async (): Promise<Utilisateur | null> => {
  try {
    const supabase = await createServerClient()
    const {
      data: { user: sbUser },
    } = await supabase.auth.getUser()
    if (!sbUser) return null

    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'utilisateurs',
      where: { supabase_uid: { equals: sbUser.id } },
      // depth 1 : les consommateurs ne lisent que des champs scalaires des
      // paroisses peuplées (id, slug, nom, nomCourt) — jamais de relation
      // de relation. depth 2 chargeait inutilement un niveau de plus.
      depth: 1,
      limit: 1,
      overrideAccess: true,
    })
    return docs[0] ?? null
  } catch {
    return null
  }
})
