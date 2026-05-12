import type { Payload } from 'payload'
import { createClient } from '@supabase/supabase-js'

import { getSupabasePublicConfig, getSupabaseSecretKey } from '../env'
import { getLogger } from '../logger'

/**
 * Efface les ressources personnelles d'un user avant suppression définitive :
 * - Médias uploadés (Supabase Storage)
 * - Calendar tokens (Payload)
 * - Inscriptions futures (Payload) — annulées
 * - Newsletter subscription (Payload)
 * - Blocked users entries (Payload)
 * - Notifications reçues (Payload)
 * - Drafts d'annonces non publiés (Payload)
 */
export async function cleanupUserResources(
  payload: Payload,
  userId: string | number,
  supabaseUid?: string | null,
): Promise<{ resourcesFreed: number }> {
  const logger = getLogger({ requestId: 'cleanup', userId: String(userId) })
  let resourcesFreed = 0

  // 1. Calendar tokens → révoquer + supprimer
  const tokensRes = await payload.find({
    collection: 'calendar-tokens',
    where: { user: { equals: userId } },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })
  for (const token of tokensRes.docs) {
    await payload.delete({
      collection: 'calendar-tokens',
      id: (token as unknown as { id: string | number }).id,
      overrideAccess: true,
    })
    resourcesFreed++
  }

  // 2. Newsletter subscribers → supprimer
  const newsletterRes = await payload.find({
    collection: 'newsletter-subscribers',
    where: { user: { equals: userId } },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })
  for (const sub of newsletterRes.docs) {
    await payload.delete({
      collection: 'newsletter-subscribers',
      id: (sub as unknown as { id: string | number }).id,
      overrideAccess: true,
    })
    resourcesFreed++
  }

  // 3. Blocked users entries → supprimer
  const blockedRes = await payload.find({
    collection: 'blocked-users',
    where: { user: { equals: userId } },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })
  for (const b of blockedRes.docs) {
    await payload.delete({
      collection: 'blocked-users',
      id: (b as unknown as { id: string | number }).id,
      overrideAccess: true,
    })
    resourcesFreed++
  }

  // 4. Notifications → supprimer
  const notifRes = await payload.find({
    collection: 'notifications',
    where: { user: { equals: userId } },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })
  for (const n of notifRes.docs) {
    await payload.delete({
      collection: 'notifications',
      id: (n as unknown as { id: string | number }).id,
      overrideAccess: true,
    })
    resourcesFreed++
  }

  // 5. Drafts d'annonces non publiés → supprimer
  const draftsRes = await payload.find({
    collection: 'annonces',
    where: {
      and: [{ auteur: { equals: userId } }, { statut: { equals: 'draft' } }],
    },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })
  for (const d of draftsRes.docs) {
    await payload.delete({
      collection: 'annonces',
      id: (d as unknown as { id: string | number }).id,
      overrideAccess: true,
    })
    resourcesFreed++
  }

  // 6. Inscriptions futures → annuler (sans notifier ici pour simplicité)
  const inscriptionsRes = await payload.find({
    collection: 'inscriptions',
    where: {
      and: [{ user: { equals: userId } }, { evenement: { exists: true } }],
    },
    depth: 1,
    limit: 1000,
    overrideAccess: true,
  })
  for (const ins of inscriptionsRes.docs) {
    await payload.delete({
      collection: 'inscriptions',
      id: (ins as unknown as { id: string | number }).id,
      overrideAccess: true,
    })
    resourcesFreed++
  }

  // 7. Médias uploadés dans Supabase Storage
  if (supabaseUid) {
    try {
      const { url } = getSupabasePublicConfig()
      const key = getSupabaseSecretKey()
      const supabase = createClient(url, key, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
      const { data: files } = await supabase.storage.from('users').list(String(userId))
      if (files && files.length > 0) {
        const paths = files.map((f) => `users/${String(userId)}/${f.name}`)
        await supabase.storage.from('users').remove(paths)
        resourcesFreed += files.length
      }
    } catch (err) {
      logger.warn({ err }, 'cleanupUserResources.storage.skip')
    }
  }

  logger.info({ userId, resourcesFreed }, 'account.cleanup.done')
  return { resourcesFreed }
}
