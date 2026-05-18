import { redirect } from 'next/navigation'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { ProfilShell } from './profil-shell'
import { serializeProfile } from '@/lib/profile/serialize-profile'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Profil — Paramètres', robots: 'noindex' }

const getParoisses = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'paroisses',
      limit: 50,
      depth: 0,
      select: { id: true, slug: true, nom: true, couleur: true },
    })
    return docs as unknown as { id: number; slug: string; nom: string; couleur: string | null }[]
  },
  ['paroisses-select-all'],
  { revalidate: 3600, tags: ['paroisses'] },
)

export default async function ProfilPage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/connexion?next=/parametres/profil')
  }

  const paroisses = await getParoisses()
  const profile = serializeProfile(user)

  return (
    <>
      <h1 className="sr-only">Profil</h1>
      <ProfilShell initialProfile={profile} paroisses={paroisses} />
    </>
  )
}
