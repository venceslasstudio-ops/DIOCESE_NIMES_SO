'use server'

import { getPayload } from 'payload'
import config from '@payload-config'

import { createServerClient } from '@/lib/supabase/server'

export async function getProfilInterlocuteurs(
  uids: string[],
): Promise<
  Record<string, { nom: string; photoUrl?: string | null; photoSaintSlug?: string | null }>
> {
  const supabase = await createServerClient()
  const {
    data: { user: currentUser },
  } = await supabase.auth.getUser()
  if (!currentUser) return {}

  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'utilisateurs',
    where: { supabase_uid: { in: uids } },
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })

  const result: Record<
    string,
    { nom: string; photoUrl?: string | null; photoSaintSlug?: string | null }
  > = {}
  for (const doc of docs) {
    const uid = typeof doc.supabase_uid === 'string' ? doc.supabase_uid : ''
    if (uid) {
      result[uid] = {
        nom: doc.nom || 'Paroissien anonyme',
        photoUrl: doc.photoUrl ?? null,
        photoSaintSlug: (doc as { photoSaintSlug?: string | null }).photoSaintSlug ?? null,
      }
    }
  }
  return result
}
